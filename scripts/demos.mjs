// The list of live demos, read from the `demo` field of src/content/showcases/*.md.
// This is the only place the list lives: sync-demos, check-demos and the deploy workflow use it,
// so adding a showcase page is the only step needed to ship a new demo.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function listDemos(dir = join(root, 'src', 'content', 'showcases')) {
  const demos = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const text = readFileSync(join(dir, file), 'utf8');
    const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const demo = front?.[1].match(/^demo:\s*["']?([\w-]+)["']?\s*$/m)?.[1];
    if (!demo) throw new Error(`${file}: no "demo:" field in the frontmatter`);
    demos.push(demo);
  }
  return demos;
}
