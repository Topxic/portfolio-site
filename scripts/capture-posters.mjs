// Captures poster images (also the no-WebGPU fallback) from the running demos through the Chrome
// DevTools Protocol. Start a WebGPU-capable Chromium with --remote-debugging-port=PORT first
// (e.g. Brave or Chrome with --enable-unsafe-webgpu --enable-features=Vulkan on Linux) and serve
// the showcases' web build over HTTP.
//   node scripts/capture-posters.mjs <demo base url> <debug port> [seconds to run before capture]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [baseUrl, port, seconds = '10'] = process.argv.slice(2);
if (!baseUrl || !port) {
  console.error('usage: capture-posters.mjs <demo base url> <debug port> [seconds]');
  process.exit(2);
}
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'posters');
mkdirSync(out, { recursive: true });

const WIDTH = 1600, HEIGHT = 900;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Demos that look better after a click: [x, y] in page pixels, then extra seconds to wait.
// pathtracer: the "calculate" checkbox, so the poster shows a converged image.
const interactions = { pathtracer: { click: [28, 369], extraSeconds: 25 } };

async function click(call, [x, y]) {
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
    await call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
}

async function capture(app) {
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?${baseUrl}/${app}.html`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  };
  const call = (method, params = {}) => new Promise((res) => { pending.set(++id, res); ws.send(JSON.stringify({ id, method, params })); });

  await call('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  await sleep(Number(seconds) * 1000);
  const extra = interactions[app];
  if (extra) {
    await click(call, extra.click);
    await sleep(extra.extraSeconds * 1000);
  }
  // The scene window starts at x=330 and fills the rest; crop a 16:9 area from it.
  const x = 332, y = 32, w = WIDTH - x - 12;
  const h = Math.round((w * 9) / 16);
  // PNG, not WebP: these renders are mostly smooth near-black gradients, and lossy WebP
  // quantises those into visible flat blocks.
  const shot = await call('Page.captureScreenshot', { format: 'png', clip: { x, y, width: w, height: Math.min(h, HEIGHT - y - 12), scale: 1200 / w } });
  writeFileSync(join(out, `${app}.png`), Buffer.from(shot.result.data, 'base64'));
  if (app === 'pathtracer') {
    // Open Graph preview (LinkedIn and others want PNG/JPG at 1200x630).
    const oh = Math.round((w * 630) / 1200);
    const og = await call('Page.captureScreenshot', { format: 'png', clip: { x, y, width: w, height: Math.min(oh, HEIGHT - y - 12), scale: 1200 / w } });
    writeFileSync(join(root, 'public', 'og.png'), Buffer.from(og.result.data, 'base64'));
  }
  console.log(`poster: ${app}`);
  ws.close();
  await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`);
}

for (const app of (process.env.ONLY ?? 'smoke3d,smoke2d,cloud,pathtracer').split(',')) await capture(app);
