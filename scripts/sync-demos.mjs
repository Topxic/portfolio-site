// Copies the web builds of the showcases into public/demos/<app>/ (index.html + js/wasm/data).
// Usage: npm run sync-demos [-- /path/to/showcases/build/web-release]
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { listDemos, root } from './demos.mjs';

const source = resolve(process.argv[2] ?? join(root, '..', 'showcases', 'build', 'web-release'));
const apps = listDemos();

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
    // The page keeps its generated script/wasm/data names; only the entry point and build info
    // are renamed.
    // <app>.build-info.json (written by the showcases build) records which commits it came from.
    const name = f === `${app}.html` ? 'index.html' : f === `${app}.build-info.json` ? 'build-info.json' : f;
    cpSync(join(source, f), join(target, name), { recursive: true }); // <app>.<name>/ is a folder
  }
  console.log(`${app}: ${files.length} files`);
}
