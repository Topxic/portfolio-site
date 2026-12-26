// Checks that every demo listed by the showcase pages is present and fits the page that embeds it.
// Usage: npm run check-demos [-- <dir>]   (default public/demos; CI passes dist/demos)
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { listDemos, root } from './demos.mjs';

// Versions of plr-engine's web/shell.html contract this site supports (see the engine's
// web/README.md). Bundles built before the marker existed have none; they are accepted with a note.
const SUPPORTED_SHELL = ['1', '2', '3'];

const dir = resolve(process.argv[2] ?? join(root, 'public', 'demos'));
const errors = [];
const nonEmpty = (p) => existsSync(p) && statSync(p).size > 0;

for (const app of listDemos()) {
  const at = (f) => join(dir, app, f);
  for (const f of ['index.html', `${app}.js`, `${app}.wasm`]) {
    if (!nonEmpty(at(f))) errors.push(`${app}: missing or empty ${f}`);
  }
  // Loaded only when a visitor makes a splat, so nobody would notice right away.
  if (app === 'splat') {
    for (const f of ['make.js', 'frames.js', 'style.css', 'colmap/dist/index.js', 'colmap/LICENSE'])
      if (!nonEmpty(at(`splat.make/${f}`))) errors.push(`splat: missing or empty splat.make/${f}`);
  }
  if (nonEmpty(at('index.html'))) {
    const html = readFileSync(at('index.html'), 'utf8');
    // DemoCanvas.astro relies on these: the canvas fills the iframe, #status reports load errors.
    for (const id of ['canvas', 'status']) {
      if (!new RegExp(`id=["']?${id}["'\\s>]`).test(html)) errors.push(`${app}: index.html has no #${id}`);
    }
    if (!html.includes(`src=${app}.js`) && !html.includes(`src="${app}.js"`)) {
      errors.push(`${app}: index.html does not load ${app}.js`);
    }
    // The HTML minifier reorders the attributes and drops quotes, so find the tag first.
    const marker = html.match(/<meta[^>]*\bname=["']?plr-shell\b[^>]*>/)?.[0];
    const shell = marker?.match(/\bcontent=["']?([\w.-]+)/)?.[1];
    if (!shell) console.log(`${app}: note: no plr-shell marker (bundle predates the shell contract)`);
    else if (!SUPPORTED_SHELL.includes(shell)) {
      errors.push(`${app}: shell contract v${shell} is not supported (supported: ${SUPPORTED_SHELL.join(', ')})`);
    }
  }
  if (existsSync(at('build-info.json'))) {
    try {
      JSON.parse(readFileSync(at('build-info.json'), 'utf8'));
    } catch (e) {
      errors.push(`${app}: build-info.json is not valid JSON (${e.message})`);
    }
  }
}

if (errors.length) {
  for (const e of errors) console.error(e);
  process.exit(1);
}
console.log(`demos ok: ${listDemos().join(', ')}`);
