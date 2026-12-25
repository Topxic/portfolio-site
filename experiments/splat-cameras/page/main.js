import { extractFeatures, reconstruct, SiftMatcher, sequentialPairs, defaultWorkers } from './colmap/dist/index.js';
import { pickFrames } from './frames.js';
import { showModel } from './view.js';

const $ = (id) => document.getElementById(id);
const phone = matchMedia('(hover: none) and (pointer: coarse)').matches;
// ?frames= and ?size= replace the choice in the list.
const query = new URLSearchParams(location.search);
const settings = {
  frames: 0,
  longSide: 0,
  // Safari does not say how much memory there is, and each worker needs a lot.
  workers: phone ? Math.min(navigator.deviceMemory >= 6 ? 4 : 2, defaultWorkers()) : defaultWorkers(),
  batch: phone ? 8 : 48, // image pairs per piece of GPU work; long pieces freeze a phone
};
const PASS_SHARE = 0.8, PASS_SECONDS = 180;
const LAST = 'splat-cameras-running';

$('detail').value = phone ? '80,1280' : '120,1280';
$('film').hidden = !phone; // desktops have no camera app to open

// A phone closes a page that takes too much memory, without an error. The next visit can tell.
const unfinished = localStorage.getItem(LAST);
if (unfinished) {
  localStorage.removeItem(LAST);
  $('crashed').hidden = false;
  $('crashed').textContent = `The last run ended without a result during: ${unfinished}. If you did not close the page yourself, the browser probably ran out of memory. Please include this line in what you send back.`;
}

let stageName = '';
function stage(name, done = 0, total = 1) {
  if (name !== stageName) localStorage.setItem(LAST, `${name} (${settings.frames} frames, ${settings.longSide} px)`);
  stageName = name;
  $('stage').textContent = total > 1 ? `${name}: ${done} of ${total}` : `${name}…`;
  if (total > 1) $('bar').value = done / total;
  else $('bar').removeAttribute('value');
}

async function describeGpu() {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) return ['WebGPU: no'];
  const { info, limits, features } = adapter;
  const mb = (bytes) => `${Math.round(bytes / 2 ** 20)} MB`;
  return [
    `GPU: ${[info?.vendor, info?.architecture, info?.description].filter(Boolean).join(' ') || 'not named'}`,
    `Largest buffer: ${mb(limits.maxBufferSize)}, bound: ${mb(limits.maxStorageBufferBindingSize)}, per stage: ${limits.maxStorageBuffersPerShaderStage}`,
    `Compute: ${limits.maxComputeInvocationsPerWorkgroup} per group, ${limits.maxComputeWorkgroupStorageSize} B shared`,
    `Features: ${['subgroups', 'shader-f16', 'timestamp-query', 'float32-filterable'].filter((f) => features.has(f)).join(', ') || 'none of interest'}`,
  ];
}

/** One small picture per frame, marked by whether its camera was found. */
function showFrames(frames, images) {
  for (const old of $('frames').children) URL.revokeObjectURL(old.src);
  $('frames').replaceChildren(...frames.map((frame, i) => {
    const picture = new Image();
    picture.src = URL.createObjectURL(frame.data);
    picture.className = images[i].registered ? 'found' : 'missing';
    picture.alt = `Frame ${i + 1}: camera ${images[i].registered ? 'found' : 'missing'}`;
    return picture;
  }));
}

const average = (values) => values.reduce((sum, v) => sum + v, 0) / Math.max(1, values.length);
const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;

let lastFile;
async function run(file) {
  lastFile = file;
  const [frames, longSide] = $('detail').value.split(',').map(Number);
  settings.frames = Number(query.get('frames')) || frames;
  settings.longSide = Number(query.get('size')) || longSide;
  document.body.classList.add('busy');
  $('crashed').hidden = $('result').hidden = $('report').hidden = true;
  $('run').hidden = false;
  const lines = [navigator.userAgent, `Screen: ${phone ? 'touch' : 'desktop'}, ${navigator.hardwareConcurrency} cores, WebCodecs: ${'VideoDecoder' in window ? 'yes' : 'no'}`];
  let lock;
  try {
    stage('Reading the video');
    lock = await navigator.wakeLock?.request('screen').catch(() => undefined);
    lines.push(...(await describeGpu()));
    const times = [performance.now()];

    const video = await pickFrames(file, settings.frames, settings.longSide, (d, n) => stage('Reading the video', d, n));
    times.push(performance.now());
    lines.push(`Video: ${video.duration.toFixed(1)} s, ${video.source}; ${video.frames.length} frames at ${video.width}x${video.height}, ${settings.workers} workers`);

    stage('Finding details', 0, video.frames.length);
    const features = await extractFeatures(video.frames, { workers: settings.workers, onProgress: (d, n) => stage('Finding details', d, n) });
    times.push(performance.now());

    // The end of the video may meet its beginning, so the two are compared as well.
    const pairs = sequentialPairs(video.frames.length, { window: 8, loop: true });
    stage('Comparing frames', 0, pairs.length);
    const matcher = await SiftMatcher.create();
    let matches;
    try {
      matches = await matcher.match(features.map((f) => f.descriptors), pairs, { batch: settings.batch, onProgress: (d, n) => stage('Comparing frames', d, n) });
    } finally {
      matcher.destroy();
    }
    times.push(performance.now());

    stage('Finding the cameras');
    const model = await reconstruct(video.frames.map((f) => f.name), features, matches);
    times.push(performance.now());

    const found = model.images.filter((i) => i.registered).length;
    const total = times.at(-1) - times[0];
    const enough = found >= PASS_SHARE * video.frames.length, quick = total <= PASS_SECONDS * 1000;
    const error = model.points.reduce((sum, p) => sum + p.error, 0) / Math.max(1, model.points.length);
    lines.push(
      `Cameras: ${found} of ${video.frames.length}, ${model.points.length} points, error ${error.toFixed(2)} px, focal ${model.camera.focal.toFixed(0)} px`,
      `Time: video ${seconds(times[1] - times[0])}, details ${seconds(times[2] - times[1])}, comparing ${seconds(times[3] - times[2])}, cameras ${seconds(times[4] - times[3])}, total ${seconds(total)}`,
      `Details per frame: ${Math.round(average(features.map((f) => f.count)))}, fewest ${Math.min(...features.map((f) => f.count))}`,
      `Matches with the next frame: ${matches.filter((m) => m.b === m.a + 1).sort((m, n) => m.a - n.a).map((m) => m.ia.length).join(' ')}`,
      `Sharpness: ${video.frames.map((f) => Math.round(f.sharpness)).join(' ')}`,
      `Found (#) and missing (.): ${model.images.map((i) => (i.registered ? '#' : '.')).join('')}`,
    );
    $('verdict').className = `verdict ${enough && quick ? 'good' : 'bad'}`;
    $('verdict').textContent = !enough
      ? `Only ${found} of ${video.frames.length} frames got a camera.`
      : `${found} of ${video.frames.length} frames got a camera in ${seconds(total)}${quick ? '. This device passes.' : ', which is slower than the 3 minutes planned.'}`;
    $('result').hidden = false;
    showFrames(video.frames, model.images);
    if (model.points.length) showModel($('view'), model);
    window.lastModel = model; // for the automatic test
  } catch (e) {
    lines.push(`Failed during "${stageName}": ${e.message}`);
    $('verdict').className = 'verdict bad';
    $('verdict').textContent = `It did not work: ${e.message}`;
    $('result').hidden = false;
  } finally {
    localStorage.removeItem(LAST);
    lock?.release();
    $('run').hidden = true;
    $('report').hidden = $('again').hidden = false;
    $('text').textContent = lines.join('\n');
    document.body.classList.remove('busy');
  }
}

for (const input of document.querySelectorAll('input[type=file]'))
  input.addEventListener('change', () => {
    const [file] = input.files;
    input.value = '';
    if (file) run(file);
  });

$('again').addEventListener('click', () => run(lastFile));

$('copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('text').textContent);
  $('copy').textContent = 'Copied';
  setTimeout(() => ($('copy').textContent = 'Copy the report'), 2000);
});
