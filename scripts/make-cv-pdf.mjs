// Renders the /cv page to public/cv.pdf so the PDF and the site share one content source.
// Run after `npm run build`, then `npm run build` again so the PDF is copied into dist/.
//
// Two ways to print, both with any Chromium-based browser:
//   1. default: headless CLI (`--print-to-pdf`); set CHROME_BIN to choose the binary.
//   2. CDP_PORT=9222 CV_URL=http://localhost:4321/cv/: ask an already running browser (started with
//      --remote-debugging-port) to print the served page. Useful where the headless CLI is broken.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'cv.pdf');

async function printViaCdp(port, url) {
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?${url}`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  };
  const call = (method, params = {}) => new Promise((res) => { pending.set(++id, res); ws.send(JSON.stringify({ id, method, params })); });
  await new Promise((r) => setTimeout(r, 2000)); // let the page load
  const pdf = await call('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false });
  writeFileSync(out, Buffer.from(pdf.result.data, 'base64'));
  ws.close();
  await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`);
}

if (process.env.CDP_PORT) {
  const url = process.env.CV_URL ?? 'http://localhost:4321/cv/';
  await printViaCdp(process.env.CDP_PORT, url);
  console.log(`Wrote ${out} via CDP`);
  process.exit(0);
}

// CV_URL prints a served page (needed for images, whose /_astro/ paths do not resolve over file://).
const page = join(root, 'dist', 'cv', 'index.html');
const target = process.env.CV_URL ?? pathToFileURL(page).href;
if (!process.env.CV_URL && !existsSync(page)) {
  console.error('dist/cv/index.html not found. Run `npm run build` first.');
  process.exit(1);
}
const candidates = [process.env.CHROME_BIN, 'chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable', 'brave', 'microsoft-edge'].filter(Boolean);
// A throwaway profile keeps this run isolated from any browser that is already open.
const profile = mkdtempSync(join(tmpdir(), 'cv-pdf-'));
for (const bin of candidates) {
  const r = spawnSync(bin, [`--user-data-dir=${profile}`, '--headless=new', '--disable-gpu', '--no-sandbox', '--no-pdf-header-footer', `--print-to-pdf=${out}`, target], { stdio: 'inherit', timeout: 60000 });
  if (r.status === 0 && existsSync(out)) {
    console.log(`Wrote ${out} using ${bin}`);
    process.exit(0);
  }
}
console.error('No working headless browser found. Install Chromium, set CHROME_BIN, or use CDP_PORT (see the header of this file).');
process.exit(1);
