// Browser helpers for UX testing the site and its WebGPU demos in headless Chromium.
// A normal page screenshot shows WebGPU canvases as black there, so `demoShot` copies the canvas
// texture back from the GPU instead. Used by the qa-tester agent (.claude/agents/qa-tester.md).
import { writeFileSync } from 'node:fs';
import { chromium, devices } from 'playwright';

/** Sizes worth testing. The phones have touch input and a mobile viewport. */
export const PROFILES = {
  phone: { ...devices['Pixel 7'] },
  'phone-landscape': { ...devices['Pixel 7 landscape'] },
  'small-phone': { ...devices['iPhone SE'], defaultBrowserType: undefined },
  tablet: { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  desktop: { viewport: { width: 1280, height: 800 } },
};

/** Runs before the page's scripts: keeps the canvas readable and remembers its last texture or context. */
function hookCanvas() {
  const { getContext } = HTMLCanvasElement.prototype;
  HTMLCanvasElement.prototype.getContext = function (type, options, ...rest) {
    if (type !== 'webgl2') return getContext.call(this, type, options, ...rest);
    const context = getContext.call(this, type, { ...options, preserveDrawingBuffer: true }, ...rest);
    if (this.isConnected) globalThis.__qaCanvas = this;
    return context;
  };
  if (!globalThis.GPUCanvasContext) return;
  const proto = GPUCanvasContext.prototype;
  const { configure, getCurrentTexture } = proto;
  proto.configure = function (config) {
    globalThis.__qaDevice = config.device;
    const usage = config.usage ?? GPUTextureUsage.RENDER_ATTACHMENT;
    return configure.call(this, { ...config, usage: usage | GPUTextureUsage.COPY_SRC });
  };
  proto.getCurrentTexture = function () {
    return (globalThis.__qaTexture = getCurrentTexture.call(this));
  };
}

/**
 * Opens a page with the given profile. `gpu: false` hides WebGPU, as in a browser without it;
 * the demos then run on WebGL 2. `webgl: false` hides WebGL 2 as well.
 * Returns { browser, page, problems }; problems collects page errors and console errors.
 */
export async function open(url, { profile = 'desktop', gpu = true, webgl = true, colorScheme = 'light' } = {}) {
  const browser = await chromium.launch({
    // Software WebGPU. Drawing to a canvas also needs the browser's own compositor on Vulkan;
    // without these flags the device is lost on the first frame and the demo stays black.
    args: [
      '--enable-unsafe-webgpu',
      '--use-webgpu-adapter=swiftshader',
      '--enable-features=Vulkan',
      '--use-vulkan=swiftshader',
      '--use-angle=swiftshader',
    ],
  });
  const context = await browser.newContext({ ...PROFILES[profile], colorScheme });
  await context.addInitScript(hookCanvas);
  if (!webgl) {
    await context.addInitScript(() => {
      const { getContext } = HTMLCanvasElement.prototype;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return type === 'webgl2' ? null : getContext.call(this, type, ...rest);
      };
    });
  }
  if (!gpu) await context.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
  await page.goto(url);
  return { browser, page, problems };
}

/** The demo's iframe, once "Launch live demo" has been pressed. */
export const demoFrame = (page) => page.frames().find((f) => f.url().includes('/demos/'));

/** Presses the launch button, accepts the no-GPU warning and gives the demo time to start. */
export async function launchDemo(page, seconds = 6) {
  await page.locator('.launch').click();
  // Software rendering, as here, brings up the no-GPU warning first.
  await page.locator('.anyway, .demo iframe').filter({ visible: true }).first().waitFor();
  const anyway = page.locator('.anyway');
  if (await anyway.isVisible()) await anyway.click();
  await page.waitForTimeout(seconds * 1000);
  return demoFrame(page);
}

/** Saves what the demo's canvas shows as a PNG. Returns the canvas size in pixels. */
export async function demoShot(frame, file) {
  const shot = await frame.evaluate(async () => {
    const webgl = globalThis.__qaCanvas;
    if (webgl) return { width: webgl.width, height: webgl.height, png: webgl.toDataURL('image/png').split(',')[1] };
    // Runs after the app's own animation-frame callback, while its texture is still valid.
    const { texture, buffer, stride } = await new Promise((ok, fail) =>
      requestAnimationFrame(() => {
        try {
          const texture = globalThis.__qaTexture;
          const device = globalThis.__qaDevice;
          if (!texture) throw new Error('the demo has not drawn a frame');
          const stride = Math.ceil((texture.width * 4) / 256) * 256;
          const buffer = device.createBuffer({
            size: stride * texture.height,
            usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
          });
          const encoder = device.createCommandEncoder();
          encoder.copyTextureToBuffer({ texture }, { buffer, bytesPerRow: stride }, [texture.width, texture.height]);
          device.queue.submit([encoder.finish()]);
          ok({ texture, buffer, stride });
        } catch (e) {
          fail(e);
        }
      })
    );
    await buffer.mapAsync(GPUMapMode.READ);
    const source = new Uint8Array(buffer.getMappedRange());
    const { width, height } = texture;
    const image = new ImageData(width, height);
    const bgra = texture.format.startsWith('bgra');
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const from = y * stride + x * 4;
        const to = (y * width + x) * 4;
        image.data[to] = source[from + (bgra ? 2 : 0)];
        image.data[to + 1] = source[from + 1];
        image.data[to + 2] = source[from + (bgra ? 0 : 2)];
        image.data[to + 3] = 255;
      }
    }
    buffer.destroy();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').putImageData(image, 0, 0);
    return { width, height, png: canvas.toDataURL('image/png').split(',')[1] };
  });
  writeFileSync(file, Buffer.from(shot.png, 'base64'));
  return { width: shot.width, height: shot.height };
}
