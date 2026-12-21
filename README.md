# portfolio-site

Static portfolio built with [Astro](https://astro.build): profile, experience, education and three
live WebGPU showcases (from [showcases](https://github.com/Topxic/showcases)). English only; no tracking, no cookies.

## Develop

```
./build-cv.sh        # build the site and print /cv/ to public/cv.pdf (headless Chromium/Brave)
./run-site.sh        # sync demos (if ../showcases is built), build, serve on http://localhost:4321
./run-site.sh --dev  # same, but with the hot-reloading dev server
```

Run `./build-cv.sh` before `./run-site.sh` so the "Download CV" button has a PDF to serve.

Demos are lazy: nothing is downloaded until a visitor clicks "Launch live demo", and the demo runs
in an iframe so removing it frees the wasm module and its GPU memory. Without WebGPU the visitor sees
the poster and a short note instead.

## Content: one source for the site and the PDF CV

| Where | What |
|---|---|
| `src/data/profile.ts` | name, title, location, links |
| `src/content/profile.png` | portrait, shown on the home page and the CV (resized to WebP at build time) |
| `src/content/education/*.md` | education entries |
| `src/content/experience/*.md` | timeline entries; `[text](url)` links in `focus` items are rendered |
| `src/content/showcases/*.md` | write-ups and demo metadata |

`/cv` is a print-optimised page rendered from the same collections. `npm run cv` turns it into
`public/cv.pdf` with a headless Chromium (`CHROME_BIN` to choose one). Where the headless CLI is
unusable, print through an already running browser instead:
`CDP_PORT=9222 CV_URL=http://localhost:4321/cv/ npm run cv`.

## Posters and link previews

There is no npm script for this because it needs a WebGPU browser: start Chrome or Brave with
`--remote-debugging-port=9222` (Linux: `--enable-unsafe-webgpu --enable-features=Vulkan`), serve the
showcases' `build/web-release`, and run `node scripts/capture-posters.mjs http://localhost:8000 9222`.
It writes `public/posters/*.png` (also the no-WebGPU fallback).

The browser must run on a display: in `--headless` both the Vulkan and the SwiftShader backends
report `navigator.gpu` but return a null adapter, so the demos render blank white.

PNG, not WebP: the renders are mostly smooth near-black gradients, which lossy WebP turns into
visible flat blocks even at quality 95.

## Hosting

Every push to `main` triggers `.github/workflows/deploy.yml`, which builds the site and uploads
`dist/` to the Cloudflare Pages project `portfolio-site` (live at
<https://portfolio-site-d19.pages.dev>). It needs two repository secrets, `CLOUDFLARE_API_TOKEN` (a
token with the *Cloudflare Pages: Edit* permission) and `CLOUDFLARE_ACCOUNT_ID`.

The deployed origin is set in two places and they must agree: `SITE_URL` in the workflow, and the
fallback `site` in `astro.config.mjs` (used by local builds). Change both when you attach a custom
domain.

`public/_headers` sets caching and security headers; Cloudflare Pages reads it from the deploy root.

### Committed build outputs

The demo bundles in `public/demos/` and `public/cv.pdf` are generated, but they are committed,
because CI builds neither the showcases' wasm nor a headless-Chromium PDF. So after changing CV
content or rebuilding the showcases, regenerate and commit them:

```
npm run sync-demos   # after rebuilding ../showcases
./build-cv.sh        # after changing anything the CV renders from
```

The workflow fails the deploy if any of them is missing from `dist/`, rather than publishing a page
with a dead "Download CV" button.
