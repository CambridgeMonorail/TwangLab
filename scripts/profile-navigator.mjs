import { build, preview } from 'vite';
import { chromium, webkit } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const audio = process.argv[2];
if (!audio) throw Error('Supply the Leave Four Open no-guitar recording path');
const configFile = resolve('apps/chord-overlay-maker/vite.config.ts');
const outDir = mkdtempSync(join(tmpdir(), 'navigator-profile-'));

// Instrument only this temporary production profiling build.
const instrumentation = {
  name: 'navigator-profile',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/PlaybackView.tsx')) {
      return "import { Profiler } from 'react';\n" + code
        .replace('<PracticeFretboard ', '<Profiler id="practice" onRender={(_, phase, ms) => window.sample?.renders.push(ms)}><PracticeFretboard ')
        .replace('</PracticeFretboard>', '</PracticeFretboard></Profiler>');
    }
    for (const name of ['PracticeFretboard', 'PracticeNavigator']) {
      if (id.endsWith('/' + name + '.tsx')) {
        if (!code.includes(' = useChordMaker();')) throw Error('Missing profiling marker in ' + name);
        return "import { useLayoutEffect as mark } from 'react';\n" + code.replace(
          ' = useChordMaker();', ' = useChordMaker(); mark(() => { if (window.sample) window.sample.' + name + '++; });'
        );
      }
    }
  },
};

async function measure(page, mode, speed) {
  await page.getByLabel('Song File (Audio/Video)').setInputFiles(resolve(audio));
  await page.getByLabel('Chord Data (Optional)').setInputFiles(resolve('docs/fixtures/leave-four-open.json'));
  await page.getByRole('tab', { name: 'Playback' }).click();
  const media = page.getByTestId('audio-player');
  const click = name => page.getByRole('button', { name, exact: true }).click();
  const seek = seconds => media.evaluate((el, t) => new Promise((done, fail) => {
    const timeout = setTimeout(() => fail(Error('Seek timed out at ' + t)), 8000);
    el.addEventListener('seeked', () => { clearTimeout(timeout); done(null); }, { once: true });
    el.currentTime = t;
  }), seconds);
  await page.getByRole('combobox', { name: 'Speed' }).selectOption(String(speed));
  if (mode === 'turnaround') {
    await click('Learn the A minor turnaround');
  } else {
    if (mode === 'study') await click('Play song study');
    else {
      await click('Show practice fretboard');
      await page.getByLabel('Show Navigator practice tab').check();
    }
    await seek(0.175);
    await click('Set A');
    await seek(7.395);
    await click('Set B');
    await click('Loop');
    await seek(0.175);
  }
  await click('Present Navigator');
  await page.getByTestId('navigator-tab').waitFor();
  if ((await media.evaluate(el => el.playbackRate)) !== speed) throw Error('Wrong playback speed');
  const metrics = await media.evaluate(async el => {
    const paints = [];
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (this.canvas.dataset.testid === 'navigator-tab') paints.push(performance.now());
      return clear.apply(this, args);
    };
    const sample = window.sample = { PracticeFretboard: 0, PracticeNavigator: 0, renders: [] };
    const start = performance.now();
    await new Promise((done, fail) => {
      let wraps = 0;
      const timeout = setTimeout(() => fail(Error('Missing loop wraps at ' + el.currentTime)), 35000);
      el.addEventListener('practice-loop-wrap', () => {
        if (++wraps === 2) { clearTimeout(timeout); done(); }
      });
      el.play().catch(fail);
    });
    window.sample = null;
    el.pause();
    const gaps = paints.slice(1).map((t, i) => t - paints[i]).sort((a, b) => a - b);
    if (!gaps.length || !sample.renders.length || !sample.PracticeNavigator) throw Error('Missing profiling samples');
    return {
      seconds: +((performance.now() - start) / 1000).toFixed(2), panel: sample.PracticeFretboard,
      navigator: sample.PracticeNavigator, subtreeMs: +sample.renders.reduce((a, b) => a + b, 0).toFixed(1),
      paints: paints.length, p95ms: +gaps[Math.floor(gaps.length * .95)].toFixed(1),
      over33ms: gaps.filter(ms => ms > 1000 / 30).length,
    };
  });
  console.log(JSON.stringify({ mode, speed, ...metrics }));
}

let browser, server;
try {
  await build({ configFile, logLevel: 'error', build: { outDir }, plugins: [instrumentation],
    resolve: { alias: { 'react-dom/client': 'react-dom/profiling' } } });
  server = await preview({ configFile, build: { outDir }, preview: { host: '127.0.0.1', port: 4388 } });
  browser = await (process.argv[3] === 'chromium' ? chromium : webkit).launch();
  console.log(browser.browserType().name(), browser.version());
  for (const mode of ['practice', 'turnaround', 'study']) {
    for (const speed of [1, 0.75]) {
      const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 2, hasTouch: true });
      page.setDefaultTimeout(8000);
      await page.goto(server.resolvedUrls.local[0]);
      await measure(page, mode, speed);
      await page.close();
    }
  }
} finally {
  await browser?.close();
  await server?.close();
  rmSync(outDir, { recursive: true, force: true });
}
