---
title: Path tracer
summary: A progressive path tracer for a signed-distance-field scene, with refraction, depth of field and image export.
order: 4
demo: pathtracer
repo: https://github.com/Topxic/showcases
tags: [WebGPU, path tracing, signed distance fields]
poster: /posters/pathtracer.webp
---
## What it does

The scene (a checkerboard floor, glossy spheres, a glass panel and coloured lights) is ray-marched.
Move the camera for a fast noisy preview, then tick **calculate** and let the image converge.
**savePicture** downloads the result as a PNG.

## How it works

Each pixel ray bounces up to fifteen times. Diffuse and glossy surfaces scatter into a hemisphere
whose spread follows the roughness; glass refracts, with Schlick's approximation choosing between
reflection and refraction. Radiance is accumulated backwards along the bounce list.

Accumulation is progressive: every frame is averaged into a running mean held in a storage buffer.
Sub-pixel jitter gives anti-aliasing and a random point on a disk around the camera gives depth of
field, focused on whatever the centre ray hits.

## Changes from the original

- The image resolution follows the window instead of being fixed at 1920 x 1080.
- Parameters are a JSON preset shared with the UI.
- Saving a picture reads the buffer back asynchronously; the browser version encodes the PNG in
  memory and starts a download.
