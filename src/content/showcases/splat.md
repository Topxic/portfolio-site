---
title: Video to Splat
summary: A Phone Video becomes a 3D Scene of Gaussian Splats, trained live in the Browser, compressed to about a Megabyte and ready to walk around in. Everything stays on your Device.
order: 6
demo: splat
size: 2 MB
repo: https://github.com/Topxic/showcases
tags: [WebGPU, gaussian-splatting, compute-shaders, COLMAP, optimization]
poster: /posters/splat.png
---
The scene you see first was filmed and trained on a phone: 15 seconds of video around a laid table. "Make one from your video" does the same with yours. Film something that stands still for 20 to 40 seconds, walk slowly around it, and use good light.

The demo picks the sharpest frames, and COLMAP finds out where the camera was for each of them. Then the training starts: tens of thousands of soft, coloured ellipsoids are drawn, compared with the photos and nudged, thousands of times. The trainer is written from scratch in compute shaders, with its derivatives worked out by hand. You can look around while the picture gets sharper.

The result is saved as an SPZ file, which other splat viewers open as well. It takes several times less space than the plain numbers, with no visible loss.

Making a splat needs WebGPU, so use a recent Chrome or Edge (Safari is not tested yet). On a phone, the low quality takes less than 10 minutes, with the page kept open. Browsers without WebGPU can still look at the first scene.

Camera poses: [COLMAP](https://colmap.github.io/) in the browser through [colmap-wasm](https://www.npmjs.com/package/colmap-wasm); its licences come [with the demo](/demos/splat/splat.make/colmap/THIRD_PARTY_NOTICES.md). Method: [3D Gaussian Splatting](https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/) with the relocation of [3DGS-MCMC](https://ubc-vision.github.io/3dgs-mcmc/).
