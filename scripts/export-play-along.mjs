import { execFileSync, spawn } from 'node:child_process';
import {
  createReadStream,
  existsSync,
  linkSync,
  lstatSync,
  unlinkSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
  createWriteStream,
} from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { build } from 'vite';
import { ffmpeg, ffprobe } from './video-tools.mjs';

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
const rate = 48000,
  fps = 30,
  bytesPerSample = 8; // stereo float32
const help = `pnpm export:play-along --audio <backing> --chart <study.json> [--output <new.mp4>]
  --guide <0-100>  Guide tone level, defaults to saved level or 55. Use 0 for backing alone.
  --preview        Render just the first 12 seconds for review.
Default output is next to the backing file. Keep media outside the repository.
Requires Playwright Chromium and FFmpeg with libx264 and ffprobe (or FFMPEG and FFPROBE).`;

function external(path) {
  const rel = relative(root, realpathSync(path));
  if (rel !== '..' && !rel.startsWith('..' + sep) && !/^[A-Za-z]:/.test(rel)) {
    throw new Error('Keep audio and video outside the repository: ' + path);
  }
}

function options() {
  const { values } = parseArgs({
    options: {
      audio: { type: 'string' },
      chart: { type: 'string' },
      output: { type: 'string' },
      guide: { type: 'string' },
      preview: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) return;
  if (!values.audio || !values.chart) throw new Error(help);
  const chart = JSON.parse(readFileSync(values.chart, 'utf8'));
  if (!chart?.study) throw new Error('Choose a chart with a written song study.');
  const level = values.guide === undefined ? chart.performance?.guidePercent ?? 55 : Number(values.guide);
  const gain = level / 100;
  if (values.guide?.trim() === '' || !Number.isFinite(level) || gain < 0 || gain > 1) {
    throw new Error('Guide level must be between 0 and 100.');
  }
  const audio = realpathSync(values.audio);
  external(audio);
  const title = basename(audio, extname(audio));
  const name = title + ' - TwangLab ' + (values.preview ? 'Preview' : 'Play Along') + ' 1080p30.mp4';
  const output = resolve(values.output || join(dirname(audio), name));
  external(dirname(output));
  if (extname(output).toLowerCase() !== '.mp4') throw new Error('Choose an .mp4 output.');
  const sidecar = output.slice(0, -4) + '.json';
  for (const path of [output, sidecar]) {
    if (existsSync(path)) throw new Error('Choose a new output. Already exists: ' + path);
  }
  return { audio, title, output, sidecar, chart, gain, preview: !!values.preview };
}

async function renderer(page, chart, duration, title, guideEnabled) {
  const bundle = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: {
        entry: join(root, 'apps/chord-overlay-maker/src/app/utils/offlineStudy.ts'),
        formats: ['iife'],
        name: 'TwangLabExport',
      },
    },
  });
  // A blank, offline JS environment for Canvas and Web Audio. No dev server,
  // filesystem access from page scripts, UI automation or playback clock.
  await page.addScriptTag({ content: bundle[0].output[0].code });
  return page.evaluateHandle(
    ([data, seconds, fallback, enabled]) => window.TwangLabExport.createRenderer(data, seconds, fallback, enabled),
    [chart, duration, title, guideEnabled]
  );
}

async function mix(study, input, dest, gain, samples) {
  let offset = 0,
    peak = 0;
  async function* blocks() {
    const stream = createReadStream(input, {
      highWaterMark: 6 * rate * bytesPerSample,
      end: samples * bytesPerSample - 1,
    });
    for await (const buffer of stream) {
      const length = buffer.length / bytesPerSample;
      const data = new Float32Array(buffer.buffer, buffer.byteOffset, length * 2);
      if (gain) {
        const encoded = await study.evaluate((r, args) => r.guide(...args), [offset, length, rate, gain]);
        const voice = Buffer.from(encoded, 'base64');
        if (voice.length !== buffer.length) throw new Error('Incomplete guide block');
        for (let i = 0; i < data.length; i++) data[i] += voice.readFloatLE(i * 4);
      }
      for (const sample of data) peak = Math.max(peak, Math.abs(sample));
      offset += length;
      yield buffer;
    }
  }
  await pipeline(blocks(), createWriteStream(dest));
  if (offset !== samples || !Number.isFinite(peak) || !peak) throw new Error('Invalid or silent mix.');
  // Preserve the pilot balance, reducing both tracks together on louder songs.
  return Math.min(1.14, 0.89 / peak);
}

async function encode(study, audio, volume, frames, dest) {
  const encoder = spawn(
    ffmpeg,
    [
      '-v',
      'error',
      '-nostdin',
      '-n',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'png',
      '-i',
      'pipe:0',
      '-f',
      'f32le',
      '-ar',
      String(rate),
      '-ac',
      '2',
      '-i',
      audio,
      '-map',
      '0:v',
      '-map',
      '1:a',
      '-af',
      'volume=' + volume,
      '-vf',
      'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-c:v',
      'libx264',
      '-profile:v',
      'high',
      '-preset',
      'veryfast',
      '-threads',
      '5',
      '-crf',
      '15',
      '-g',
      '60',
      '-video_track_timescale',
      '15360',
      '-c:a',
      'aac',
      '-b:a',
      '320k',
      '-movflags',
      '+faststart',
      dest,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] }
  );
  const finished = new Promise((accept, reject) => {
    encoder.on('error', reject);
    encoder.on('close', (code) => (code === 0 ? accept() : reject(new Error('FFmpeg exited ' + code))));
  });
  async function* images() {
    for (let i = 0; i < frames; i += 6) {
      const batch = await study.evaluate(
        (r, [start, count, fps]) => Array.from({ length: count }, (_, j) => r.frame((start + j) / fps)),
        [i, Math.min(6, frames - i), fps]
      );
      for (const png of batch) yield Buffer.from(png, 'base64');
      if (i % 300 === 0) console.log('Frames', i + batch.length, '/', frames);
    }
  }
  try {
    await Promise.all([pipeline(images(), encoder.stdin), finished]);
  } finally {
    if (encoder.exitCode === null) encoder.kill();
  }
}

function checkVideo(file, frames) {
  const {
    streams: [v, a],
  } = JSON.parse(execFileSync(ffprobe, ['-v', 'error', '-show_streams', '-of', 'json', file]));
  if (
    v?.codec_name !== 'h264' ||
    !['High', '100'].includes(v.profile) ||
    v.width !== 1920 ||
    v.height !== 1080 ||
    v.avg_frame_rate !== '30/1' ||
    v.time_base !== '1/15360' ||
    v.color_space !== 'bt709' ||
    Number(v.nb_frames) !== frames ||
    Number(v.start_time) !== 0 ||
    a?.codec_name !== 'aac' ||
    a.channels !== 2 ||
    Number(a.sample_rate) !== rate ||
    Number(a.start_time) !== 0 ||
    !(Math.abs(Number(a.duration) - frames / fps) <= 1 / fps)
  ) {
    throw new Error('Encoded streams did not pass the Studio format and timing checks.');
  }
}

async function run() {
  const opts = options();
  if (!opts) return console.log(help);
  const { audio, output, sidecar, chart, title, gain, preview } = opts;
  for (const tool of [ffmpeg, ffprobe]) {
    try {
      execFileSync(tool, ['-version']);
    } catch {
      throw new Error('Cannot run ' + tool + '. Install FFmpeg and ffprobe or set FFMPEG and FFPROBE.');
    }
  }
  const work = mkdtempSync(join(dirname(output), '.twanglab-'));
  let browser;
  try {
    const backing = join(work, 'backing.f32'),
      mixed = join(work, 'mix.f32'),
      movie = join(work, 'performance.mp4');
    execFileSync(ffmpeg, [
      '-v',
      'error',
      '-nostdin',
      '-protocol_whitelist',
      'file',
      '-i',
      audio,
      '-map',
      '0:a:0',
      '-ac',
      '2',
      '-ar',
      String(rate),
      '-f',
      'f32le',
      backing,
    ]);
    const total = statSync(backing).size / bytesPerSample;
    const samples = preview ? Math.min(total, 12 * rate) : total;
    const frames = Math.ceil((samples * fps) / rate);
    browser = await chromium.launch();
    const page = await browser.newPage({ offline: true });
    const study = await renderer(page, chart, total / rate, title, gain > 0);
    const data = await study.evaluate((r) => r.chart);
    console.log('Rendering', frames, 'frames at 30 fps. Guide', Math.round(gain * 10000) / 100 + '%.');
    const volume = await mix(study, backing, mixed, gain, samples);
    await encode(study, mixed, volume, frames, movie);
    checkVideo(movie, frames);
    const manifest = join(work, 'handoff.json');
    writeFileSync(
      manifest,
      JSON.stringify(
        {
          ...data,
          performance: {
            file: basename(output),
            preview,
            frames,
            fps,
            samples,
            sampleRate: rate,
            guidePercent: Math.round(gain * 10000) / 100,
            mixGain: volume,
            firstBeat: data.study.beats[0],
            firstNote: data.study.notes[0].time,
          },
        },
        null,
        2
      ) + '\n'
    );
    // Same-filesystem links publish only complete files and never overwrite a prior take.
    linkSync(movie, output);
    try {
      linkSync(manifest, sidecar);
    } catch (error) {
      // A different writer may have replaced our movie while publishing the chart.
      const source = statSync(movie, { bigint: true });
      const published = lstatSync(output, { bigint: true, throwIfNoEntry: false });
      if (published?.dev === source.dev && published.ino === source.ino) unlinkSync(output);
      throw error;
    }
    console.log('Verified Studio format. Saved', output, 'and', sidecar);
  } finally {
    await browser?.close();
    rmSync(work, { recursive: true, force: true });
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
