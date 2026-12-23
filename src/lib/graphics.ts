// What a demo would run on in this browser. The engine takes WebGPU if there is any, else WebGL 2.
// Both can be drawn by the processor instead of a GPU, which is many times slower. Browsers do not
// say so clearly: Chrome gives such a WebGL context even with failIfMajorPerformanceCaveat, so the
// renderer's name decides.

/** What the browser offers: the renderer's name for each API, null without the API. */
export interface Offer { webgpu: string | null; webgl2: string | null; }
export interface Choice {
  backend: 'webgpu' | 'webgl2' | null;
  /** The processor draws, not a GPU. */
  software: boolean;
}

const SOFTWARE = /swiftshader|llvmpipe|lavapipe|softpipe|basic render|software|\bwarp\b/i;

export const isSoftware = (renderer: string) => SOFTWARE.test(renderer);

/** WebGPU first, but WebGL 2 if only that one runs on a GPU. An unknown name counts as a GPU. */
export function choose({ webgpu, webgl2 }: Offer): Choice {
  if (webgpu !== null && !isSoftware(webgpu)) return { backend: 'webgpu', software: false };
  if (webgl2 !== null && !isSoftware(webgl2)) return { backend: 'webgl2', software: false };
  const backend = webgpu !== null ? 'webgpu' : webgl2 !== null ? 'webgl2' : null;
  return { backend, software: backend !== null };
}

async function webgpuRenderer(): Promise<string | null> {
  const adapter = await (navigator as any).gpu?.requestAdapter().catch(() => null);
  if (!adapter) return null;
  const { vendor, architecture, device, description, isFallbackAdapter } = adapter.info ?? {};
  return [vendor, architecture, device, description, isFallbackAdapter && 'software'].filter(Boolean).join(' ');
}

/** Null also without float textures to draw to, which the engine needs on WebGL 2. */
function webgl2Renderer(): string | null {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return null;
  // Firefox gives the name as RENDERER; elsewhere that is only "WebKit WebGL".
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
  const usable = gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('WEBGL_lose_context')?.loseContext(); // browsers allow only a few at a time
  return usable ? name : null;
}

/** `webgl`: the demo can also run on WebGL 2. */
export async function checkGraphics(webgl: boolean): Promise<Choice> {
  return choose({ webgpu: await webgpuRenderer(), webgl2: webgl ? webgl2Renderer() : null });
}
