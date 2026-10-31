// Copies the web builds of the showcases into public/demos/<app>/ (index.html + js/wasm/data).
// Usage: npm run sync-demos [-- /path/to/showcases/build/web-release]
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(process.argv[2] ?? join(root, '..', 'showcases', 'build', 'web-release'));
const apps = ['smoke3d', 'smoke2d', 'cloud', 'pathtracer'];

if (!existsSync(source)) {
  console.error(`No web build at ${source}. Build the showcases first (cmake --preset web-release).`);
  process.exit(1);
}
for (const app of apps) {
  const files = readdirSync(source).filter((f) => f.startsWith(`${app}.`));
  if (!files.some((f) => f.endsWith('.wasm'))) {
    console.error(`Missing ${app}.wasm in ${source}`);
    process.exit(1);
  }
  const target = join(root, 'public', 'demos', app);
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  for (const f of files) {
    // The page keeps its generated script/wasm/data names; only the entry point is renamed.
    cpSync(join(source, f), join(target, f === `${app}.html` ? 'index.html' : f));
  }
  console.log(`${app}: ${files.length} files`);
}
