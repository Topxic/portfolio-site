# portfolio-site

Static portfolio built with [Astro](https://astro.build): profile, experience, skills, four live
WebGPU showcases (from [showcases](../showcases)) and a page about the
[darling-engine](../darling-engine). English only; no tracking, no cookies.

## Develop

```
npm install
npm run sync-demos   # copy the showcases' web build into public/demos (build it first)
npm run dev
```

Demos are lazy: nothing is downloaded until a visitor clicks "Launch live demo", and the demo runs
in an iframe so removing it frees the wasm module and its GPU memory. Without WebGPU the visitor sees
the poster and a short note instead.

## Content: one source for the site and the PDF CV

| Where | What |
|---|---|
| `src/data/profile.ts` | name, title, pitch, about text, links. **Fill in the TODOs.** |
| `src/content/experience/*.md` | timeline entries; `placeholder: true` shows a badge until replaced |
| `src/content/skills.json` | skill groups; each skill links to the showcases that demonstrate it |
| `src/content/showcases/*.md` | write-ups and demo metadata |
| `src/content/hobby/*.md` | smaller projects |

`/cv` is a print-optimised page rendered from the same collections. `npm run cv` turns it into
`public/cv.pdf` with a headless Chromium (`CHROME_BIN` to choose one). Where the headless CLI is
unusable, print through an already running browser instead:
`CDP_PORT=9222 CV_URL=http://localhost:4321/cv/ npm run cv`.

## Posters and link previews

There is no npm script for this because it needs a WebGPU browser: start Chrome or Brave with
`--remote-debugging-port=9222` (Linux: `--enable-unsafe-webgpu --enable-features=Vulkan`), serve the
showcases' `build/web-release`, and run `node scripts/capture-posters.mjs http://localhost:8000 9222`.
It writes `public/posters/*.webp` (also the no-WebGPU fallback) and `public/og.png`.

## Before publishing

- Replace the placeholder experience entry and add an email (and LinkedIn) in `src/data/profile.ts`.
- Set `SITE_URL` (absolute Open Graph URLs) and review `.github/workflows/deploy.yml`.
- Hosting: Cloudflare Pages is recommended; no special headers are needed because the demos use no
  threads.
