# Test page: cameras from a video

Throwaway page for step 1 of the Gaussian splat showcase. It answers one question on real devices: can
COLMAP find the cameras of a phone video inside the browser, and how long does it take? Not part of the site;
it is published only on a Cloudflare Pages preview address (`.github/workflows/splat-cameras.yml`).

    ./build.sh && npx serve dist

The page passes if at least 80% of the frames get a camera, in under 3 minutes on a phone.
Videos stay on the device.
