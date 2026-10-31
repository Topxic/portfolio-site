---
title: 3D smoke simulation
summary: A grid-based fluid solver on the GPU with a ray-marched renderer. It runs in the browser on WebGPU.
order: 1
demo: smoke3d
repo: https://github.com/Topxic/showcases
tags: [WebGPU, compute shaders, fluid simulation, ray marching]
poster: /posters/smoke3d.webp
---
## What it does

Smoke rises from a source in a box, splits around four obstacles and spreads under a fifth one. The
solver and the renderer both run on the GPU; every parameter on the left can be changed live.

## The algorithm

The simulation is a staggered MAC grid: velocity components live on cell faces, pressure and smoke
density at cell centres. A frame runs these compute passes:

1. add gravity and (re)build the obstacle mask,
2. make the velocity field divergence-free with red-black Gauss-Seidel and over-relaxation, in two
   checkerboard passes per iteration so neighbouring cells never race,
3. extrapolate the boundary velocities,
4. advect velocity, then smoke, semi-Lagrangian style with manual trilinear sampling.

The renderer ray-marches the density grid with a 3D DDA and shades the obstacles with Blinn-Phong.

## Making it fit WebGPU

The original used ten storage buffers, a 1,024-invocation workgroup and a uniform that changed
between dispatches. None of that is allowed by WebGPU's default limits.

- **Ten buffers became six.** The three velocity components share one buffer.
- **No copy passes.** The current and next fields are two prebuilt bind groups that swap each frame,
  which replaced two full-grid copy dispatches.
- **256 invocations per workgroup**, the WebGPU default maximum (8 x 8 x 4).
- **Per-iteration index through a dynamic uniform offset.** `queue.writeBuffer` takes effect at
  submit, so a value changed between dispatches would be overwritten. One buffer holds a slot per
  pass and each dispatch binds a different offset.
- **Read-only storage in the fragment stage**, with separate bind group layouts for simulation and
  rendering.

## What porting found

Two latent bugs in the original: the W velocity component used different index layouts for reading
and writing (invisible on grids with equal x and y size), and one averaging function overwrote its
sum instead of accumulating. A 40 x 24 x 90 grid exposed the first one.
