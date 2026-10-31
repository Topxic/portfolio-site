---
title: Volumetric cloud renderer
summary: A ray-marched cloud with Beer-powder absorption and two-lobe scattering, driven by noise textures that the GPU generates in milliseconds.
order: 3
demo: cloud
repo: https://github.com/Topxic/showcases
tags: [WebGPU, volume rendering, procedural noise]
poster: /posters/cloud.webp
---
## What it does

A signed-distance volume that morphs between a sphere and a box is filled with cloud density and
lit by a point light. Absorption, scattering, exposure and the noise parameters can be changed live;
the two buttons regenerate the noise.

## Rendering

The camera ray first marches the bounding shape, then steps through the volume with a jittered
step size to hide banding. Each sample takes density from two tileable 3D textures (Worley and
fractal Perlin noise) that drift with the wind. A second ray towards the light gives the in-scatter,
weighted by a Henyey-Greenstein phase function with a forward and a backward lobe.

## GPU noise generation

The original generated both textures on the CPU and uploaded them as 32-bit float RGBA.
Here two compute passes do the job:

1. generate raw values into a storage buffer and track the global minimum and maximum with atomics
   (floats are mapped to integers that sort like floats, so `atomicMin` works),
2. normalise into a 3D `rgba16float` storage texture.

16-bit float textures are filterable on every WebGPU device, unlike 32-bit float.

## Shader portability notes

WGSL requires texture sampling with implicit derivatives to be in uniform control flow, which a ray
march loop is not, so the noise is read with an explicit level of detail. WGSL also has no combined
image samplers, so textures and samplers are separate bindings that the OpenGL backend recombines.
