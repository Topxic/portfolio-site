import assert from 'node:assert/strict';
import { test } from 'node:test';
import { choose, isSoftware } from '../src/lib/graphics.ts';

const GPU = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)';
const CPU = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)';

test('software renderers are recognised by name', () => {
  for (const name of [
    CPU,
    'google swiftshader',
    'llvmpipe (LLVM 19.1.7, 256 bits)',
    'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'microsoft warp',
    'Apple Software Renderer',
  ]) assert.equal(isSoftware(name), true, name);
});

test('GPUs and unknown names are not', () => {
  for (const name of [GPU, 'nvidia ampere', 'Apple GPU', 'Mozilla', 'Mesa Intel(R) UHD Graphics 620 (KBL GT2)', '']) {
    assert.equal(isSoftware(name), false, name);
  }
});

test('WebGPU on a GPU comes first', () => {
  assert.deepEqual(choose({ webgpu: 'nvidia ampere', webgl2: GPU }), { backend: 'webgpu', software: false });
});
test('WebGL 2 on a GPU is better than WebGPU without one', () => {
  assert.deepEqual(choose({ webgpu: 'google swiftshader', webgl2: GPU }), { backend: 'webgl2', software: false });
});
test('without a GPU the demo can run, but in software', () => {
  assert.deepEqual(choose({ webgpu: null, webgl2: CPU }), { backend: 'webgl2', software: true });
  assert.deepEqual(choose({ webgpu: 'google swiftshader', webgl2: CPU }), { backend: 'webgpu', software: true });
});
test('without either API nothing runs', () => {
  assert.deepEqual(choose({ webgpu: null, webgl2: null }), { backend: null, software: false });
});
