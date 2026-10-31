---
title: 2D smoke simulation
summary: The same solver in two dimensions, and still smooth at 60 frames per second on a grid of half a million cells.
order: 2
demo: smoke2d
repo: https://github.com/Topxic/showcases
tags: [WebGPU, compute shaders, fluid simulation]
poster: /posters/smoke2d.webp
---
## What it does

A jet of smoke hits a wall with gaps and rolls up into vortices. The grid size, pressure
iterations, gravity and over-relaxation are all adjustable, up to 2048 cells per axis.

## How it relates to the 3D version

This is the 3D solver with the z axis removed: same pass structure, same ping-pong bind groups and
the same dynamic-offset trick for the red-black iterations, with 16 x 16 workgroups. The original 2D
program only ever dispatched its first pass, so the full solver here was derived from the finished 3D
one rather than ported.

The obstacle layout is written for larger grids than the 128 x 128 default. Raise the resolution to
see the extra obstacles appear.
