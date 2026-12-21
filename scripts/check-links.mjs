// Checks every internal link and asset reference in the built site (dist/) points at a file.
// Usage: npm run check-links [-- <dir>]   (run after npm run build)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { root } from './demos.mjs';

const dist = resolve(process.argv[2] ?? join(root, 'dist'));
if (!existsSync(dist)) {
  console.error(`No build at ${dist}. Run npm run build first.`);
  process.exit(1);
}

const htmlFiles = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      // The demo bundles are emscripten output; their own references are checked by check-demos.
      if (relative(dist, p) !== 'demos') walk(p);
    } else if (entry.name.endsWith('.html')) htmlFiles.push(p);
  }
};
walk(dist);

// A URL resolves if it names a file, or a directory with an index.html (build.format: 'directory').
const resolves = (target) =>
  existsSync(target) && (statSync(target).isFile() || existsSync(join(target, 'index.html')));

const broken = [];
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  for (const [, url] of html.matchAll(/\s(?:href|src|srcset|poster)=["']?([^"'\s>]+)/g)) {
    if (/^(?:[a-z]+:|\/\/|#|data:)/i.test(url)) continue; // external, mailto:, fragment, inline
    const path = decodeURIComponent(url.split(/[?#]/)[0]);
    if (!path) continue;
    const target = path.startsWith('/') ? join(dist, path) : join(dirname(file), path);
    if (!resolves(target)) broken.push(`${relative(dist, file)}: ${url}`);
  }
}

if (broken.length) {
  console.error(`${broken.length} broken internal link(s):`);
  for (const b of broken) console.error(`  ${b}`);
  process.exit(1);
}
console.log(`links ok: ${htmlFiles.length} pages`);
