# portfolio-site

Static portfolio built with [Astro](https://astro.build): profile, experience, education and four
live showcases on WebGPU or WebGL 2 (from [showcases](https://github.com/Topxic/showcases)). English only; no tracking, no cookies.
How the site, the showcases and the engine fit together is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Develop

```
./build-cv.sh        # build the site and print /cv/ to public/cv.pdf (headless Chromium/Brave)
./run-site.sh        # sync demos (if ../showcases is built), build, serve on http://localhost:4321
./run-site.sh --dev  # same, but with the hot-reloading dev server
```

Run `./build-cv.sh` before `./run-site.sh` so the "Download CV" button has a PDF to serve.

Demos are lazy: nothing is downloaded until a visitor clicks "Launch live demo", and the demo runs
in an iframe so removing it frees the wasm module and its GPU memory. The demos run on
WebGPU, or on WebGL 2 where the browser has none (`backends` in a demo's `build-info.json` says what it
can do). A visitor with neither sees the poster and a short note instead. Where the browser draws without a
GPU, a warning comes before the demo starts, with steps to fix it (`src/lib/graphics.ts` decides).

## Content: one source for the site and the PDF CV

| Where | What |
|---|---|
| `src/data/profile.ts` | name, title, location, links |
| `src/content/profile.png` | portrait, shown on the home page and the CV (resized to WebP at build time) |
| `src/content/education/*.md` | education entries |
| `src/content/experience/*.md` | timeline entries; `[text](url)` links in `focus` items are rendered |
| `src/content/showcases/*.md` | write-ups and demo metadata; `demo:` is the only list of demos (sync and checks read it) |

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

## Version

The footer shows the version from `package.json` (`v1.0.1`). Every pull request must raise it, or
`check-version` fails CI:

- `npm version patch --no-git-tag-version` for fixes, content edits and demo updates
- `npm version minor --no-git-tag-version` for new features or pages
- `npm version major --no-git-tag-version` for a redesign or a breaking change

The demo pull requests that showcases opens bump the patch version themselves.

## Checks

| Command | What it checks |
| --- | --- |
| `npm run check` | `astro check`: types and Astro diagnostics |
| `npm test` | Unit tests: when a demo counts as running without a GPU |
| `npm run check-demos [-- dir]` | Every demo listed by the showcase pages has its `index.html`, `.js` and `.wasm` in `public/demos` (or `dir`), the page has the `#canvas` and `#status` elements `DemoCanvas` needs, the engine's page-shell version is supported, and `build-info.json` parses |
| `npm run check-links` | After `npm run build`: every internal link and asset in `dist/` exists |
| `npm run check-version [-- base]` | `package.json`'s version is `major.minor.patch`, higher than on `base` (default `origin/main`), and matches `package-lock.json` |

`.github/workflows/ci.yml` runs all of them (and the build) on pull requests; `deploy.yml` runs them
before publishing.

`check-demos` accepts the page-shell versions in `SUPPORTED_SHELL`. When plr-engine changes the
contract in its `web/README.md`, it bumps the version, and this list must be updated with the
rebuilt demos. Bundles synced before the contract existed have no version and pass with a note.

### UX testing

The `qa-tester` agent ([.claude/agents/qa-tester.md](.claude/agents/qa-tester.md)) uses the built site
like a visitor, on phone and desktop sizes, and reports what gets in the way. It changes nothing.
Start it from Claude Code in this repository, for example with "Use the qa-tester agent on the smoke
demo". Its browser helpers are in `scripts/qa/browser.mjs`; they need a Playwright browser once
(`npx playwright install chromium`).

### Committed build outputs

The demo bundles in `public/demos/` and `public/cv.pdf` are generated, but they are committed,
because CI builds neither the showcases' wasm nor a headless-Chromium PDF. So after changing CV
content or rebuilding the showcases, regenerate and commit them:

```
npm run sync-demos   # after rebuilding ../showcases (or: npm run sync-demos -- <folder>)
./build-cv.sh        # after changing anything the CV renders from
```

Normally the demos arrive as a pull request: showcases CI opens one (branch
`demos/showcases-main`) whenever its `main` changes, with the bundles and their
`build-info.json`. Each showcase page then shows which showcases and engine commits its demo was
built from.

The workflow fails the deploy if any of them is missing from `dist/`, rather than publishing a page
with a dead "Download CV" button.
