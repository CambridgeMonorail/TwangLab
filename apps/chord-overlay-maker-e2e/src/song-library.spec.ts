import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { test, wav } from './library-fixture';

test('keeps long recording names inside narrow playback screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const name = 'long-recording-name-'.repeat(6) + '.wav';
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name, mimeType: 'audio/wav', buffer: wav,
  });
  await page.getByRole('tab', { name: 'Playback' }).click();
  await expect(page.getByTestId('info-box').getByTitle(name)).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('orders practice saves and recovers from a library transaction abort', async ({ libraryPage: page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Save regression.wav',
    mimeType: 'audio/wav',
    buffer: wav,
  });
  await page.getByLabel('Chord Data (Optional)').setInputFiles({
    name: 'chart.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([{ name: 'Em7', time: 0.5 }])),
  });
  await expect(page.getByText('1 chord loaded')).toBeVisible();
  const editor = page.getByRole('tab', { name: 'Editor' });
  await editor.click();
  const chord = page.getByLabel('Chord 1 name', { exact: true });
  const saveChanges = page.getByRole('button', { name: 'Save Changes' });
  await expect(chord).toHaveValue('Em7');
  await chord.fill('E7');
  await expect(chord).toHaveValue('E7');
  await expect(saveChanges).toBeEnabled();
  await saveChanges.click();
  await expect(page.getByText('Saved to Song library.', { exact: true })).toBeVisible();

  const speed = page.getByRole('combobox', { name: 'Speed' });
  // Hold the first write before its transaction starts. A later change must
  // stay pending until both writes can commit in the order the user made them.
  await page.evaluate(() => {
    const open = indexedDB.open.bind(indexedDB);
    indexedDB.open = (name, version) => {
      indexedDB.open = open;
      const request = open(name, version);
      const original = Object.getOwnPropertyDescriptor(IDBOpenDBRequest.prototype, 'onsuccess')
        ?? Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess');
      Object.defineProperty(request, 'onsuccess', {
        set(handler: (event: Event) => void) {
          original?.set?.call(request, (event: Event) => {
            window.addEventListener('release-library-open', () => handler(event), { once: true });
            document.body.dataset.libraryOpenHeld = 'true';
          });
        },
      });
      return request;
    };
  });
  await speed.selectOption('0.9');
  await speed.selectOption('0.75');
  await expect(page.getByText('Speed: Saving… Wait for Saved before reloading.')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-library-open-held', 'true');
  await page.evaluate(() => window.dispatchEvent(new Event('release-library-open')));
  await expect(page.getByText('Speed: Saved to Song library.')).toBeVisible();

  // Abort writes in this test's isolated browser context. Reads still work.
  const failNextWrite = () => page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      IDBObjectStore.prototype.put = put;
      const request = put.apply(this, args);
      request.addEventListener('success', () => this.transaction.abort(), { once: true });
      return request;
    };
  });

  await failNextWrite();
  await speed.selectOption('0.5');
  await expect(page.getByText('Speed: Save failed. This change applies for this session only.')).toBeVisible();
  const setup = page.getByRole('tab', { name: 'Setup' });
  const openSong = page.getByRole('button', { name: /Open Save regression/ });
  await setup.click();
  await openSong.click();
  await expect(speed).toHaveValue('0.75');

  await failNextWrite();
  await expect(chord).toHaveValue('E7');
  await chord.fill('Am7');
  await expect(chord).toHaveValue('Am7');
  await expect(saveChanges).toBeEnabled();
  await saveChanges.click();
  await expect(page.getByText(/Song library save failed. Applied for this session only/)).toBeVisible();
  await page.getByRole('tab', { name: 'Chords' }).click();
  await page.evaluate(() => {
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      if (args[0] === 'Am7') this.canvas.dataset.correctedChord = args[0];
      fillText.apply(this, args);
    };
  });
  await page.getByRole('button', { name: /Seek to Am7/ }).click();
  await expect(page.getByRole('tab', { name: 'Playback', selected: true })).toBeVisible();
  // Verify the corrected chord at a real media seek without relying on the
  // headless runner's audio output to advance the playback clock.
  const audio = page.locator('audio');
  await expect.poll(() => audio.evaluate((element: HTMLAudioElement) =>
    element.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !element.seeking
      ? element.currentTime
      : -1,
  )).toBeCloseTo(0.5, 2);
  await expect(page.locator('canvas[data-corrected-chord="Am7"]')).toBeVisible();
  await editor.click();
  await page.getByRole('button', { name: 'Export JSON' }).click();
  await expect(page.getByRole('dialog').locator('pre')).toContainText('"name": "Am7"');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download JSON' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.json$/);

  // A separate tab can still reopen the committed entry while the correction
  // remains available for retry in the original view.
  const reopened = await page.context().newPage();
  await reopened.goto('/');
  await reopened.getByRole('button', { name: /Open Save regression/ }).click();
  await expect(reopened.getByLabel('Chord 1 name', { exact: true })).toHaveValue('E7');
  await reopened.close();

  await page.getByRole('button', { name: 'Retry Save', exact: true }).click();
  await expect(page.getByText('Saved to Song library.', { exact: true })).toBeVisible();
  await page.reload();
  await openSong.click();
  await expect(chord).toHaveValue('Am7');
  await expect(speed).toHaveValue('0.75');
});

test.describe('landscape practice overlay', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 });

  test('prioritises a long active chord through rapid changes and resize', async ({ page }) => {
    const longChord = 'Cmaj7#11/G';
    const rapidChords = [
      { name: 'Dm7', time: 0.4 },
      { name: longChord, time: 0.5 },
      { name: 'G7', time: 0.6 },
      { name: 'Am7', time: 1.6 },
    ];

    await page.addInitScript(() => {
      const clearRect = CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect = function (...args) {
        this.canvas.dataset.activeChord = '';
        this.canvas.dataset.chordLabels = '';
        clearRect.apply(this, args);
      };
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (...args) {
        if (this.fillStyle === '#222222') this.canvas.dataset.activeChord = args[0];
        if (args[3] !== undefined) this.canvas.dataset.chordLabels += ` ${args[0]}`;
        fillText.apply(this, args);
      };
    });

    await page.goto('/');
    await page.getByLabel('Song File (Audio/Video)').setInputFiles({
      name: 'Fast changes.wav',
      mimeType: 'audio/wav',
      buffer: wav,
    });
    await page.getByLabel('Chord Data (Optional)').setInputFiles({
      name: 'fast-changes.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(rapidChords)),
    });
    await page.getByRole('tab', { name: 'Editor' }).click();
    await page.getByRole('button', { name: 'Seek to 0.500 seconds' }).press('Enter');

    const canvas = page.locator('canvas');
    await expect(canvas).toHaveAttribute('data-active-chord', longChord);
    await expect(canvas).toHaveAttribute('data-chord-labels', /G7 Next/);
    await expect(canvas).not.toHaveAttribute('data-chord-labels', /Dm7/);
    await page.getByRole('button', { name: 'Hide chord diagrams' }).press('Space');
    await expect(canvas).toHaveAttribute('data-active-chord', longChord);

    await page.getByRole('tab', { name: 'Playback' }).click();
    await expect(canvas).toHaveAttribute('data-active-chord', longChord);
    await page.getByRole('button', { name: 'Set A', exact: true }).press('Enter');
    await page.getByRole('tab', { name: 'Editor' }).click();
    await page.getByRole('button', { name: 'Seek to 0.600 seconds' }).press('Enter');
    await page.getByRole('tab', { name: 'Playback' }).click();
    await expect(canvas).toHaveAttribute('data-active-chord', 'G7');
    await page.getByRole('button', { name: 'Set B', exact: true }).tap();
    await expect(page.getByText('A 0:00.500 · B 0:00.600')).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(canvas).toHaveAttribute('data-active-chord', 'G7');
    await expect(canvas).toHaveAttribute('data-chord-labels', /Am7/);
  });
});

test('draws the active fingering on paused seeks beyond the diagram cache limit', async ({ page }) => {
  test.setTimeout(60_000);
  const names = [
    'G', 'A', 'B', 'C', 'D', 'E', 'F', 'Am', 'Bm', 'Cm',
    'Dm', 'Em', 'Fm', 'Gm', 'A7', 'B7', 'C7b9', 'D9',
  ];
  await page.addInitScript(() => {
    const prototype = CanvasRenderingContext2D.prototype;
    const { clearRect, fillText, drawImage } = prototype;
    const activeCenters = new WeakMap<HTMLCanvasElement, number>();
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      if (document.documentElement.dataset.diagramDecode === 'hold') {
        document.documentElement.dataset.diagramDecode = 'pending';
        await new Promise<void>(resolve =>
          window.addEventListener('release-diagram', () => resolve(), { once: true }));
      }
      return decode.call(this);
    };
    prototype.clearRect = function (...args) {
      activeCenters.delete(this.canvas);
      delete this.canvas.dataset.activeDiagram;
      clearRect.apply(this, args);
    };
    prototype.fillText = function (...args) {
      if (this.fillStyle === '#222222') {
        if (this.canvas.dataset.activeChord !== args[0]) {
          this.canvas.dataset.activeSince = String(performance.now());
          delete this.canvas.dataset.diagramLag;
        }
        this.canvas.dataset.activeChord = args[0];
        activeCenters.set(this.canvas, args[1]);
      }
      fillText.apply(this, args);
    };
    prototype.drawImage = function (image, ...args) {
      Reflect.apply(drawImage, this, [image, ...args]);
      if (image instanceof HTMLImageElement && args.length === 4 &&
          Math.abs(args[0] + args[2] / 2 - (activeCenters.get(this.canvas) ?? Infinity)) < 0.01) {
        this.canvas.dataset.activeDiagram = image.src;
        this.canvas.dataset.diagramLag ??= String(performance.now() - Number(this.canvas.dataset.activeSince));
      }
    };
  });

  const importChart = async (chords: string[]) => {
    await page.getByRole('tab', { name: 'Setup' }).click();
    await page.getByLabel('Chord Data (Optional)').setInputFiles({
      name: 'diagram-coverage.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(chords.map((name, i) => ({ name, time: i / 10 })))),
    });
    await page.getByRole('tab', { name: 'Editor' }).click();
  };

  await page.goto('/');
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Diagram coverage.wav',
    mimeType: 'audio/wav',
    buffer: wav,
  });
  const canvas = page.getByTestId('chord-overlay-canvas');
  const check = async (name: string, time: number, supported = true) => {
    await page.getByRole('button', { name: `Seek to ${time.toFixed(3)} seconds` }).press('Enter');
    await expect(canvas).toHaveAttribute('data-active-chord', name);
    if (supported) {
      await expect(canvas).toHaveAttribute('data-active-diagram', /^data:image\/svg/);
    } else {
      await expect(canvas).not.toHaveAttribute('data-active-diagram', /.+/);
    }
    if (process.env['MEASURE_DIAGRAMS']) {
      console.log(name, await canvas.getAttribute('data-diagram-lag'), 'ms from first active label to first diagram');
    }
    return canvas.getAttribute('data-active-diagram');
  };

  await importChart(names);
  const first = await check('G', 0);
  for (const [index, name] of names.entries()) {
    if (index > 0) await check(name, index / 10);
  }
  expect(await check('G', 0)).toBe(first);

  await importChart(['G/D', 'F#m7b5', 'C6add9', 'G/B', 'N.C.', 'Am7', 'F7']);
  const inversion = await check('G/D', 0);
  expect(inversion).not.toBe(first);
  expect(decodeURIComponent(inversion ?? '')).toContain('>3fr<');
  const uncommon = await check('F#m7b5', 0.1);
  await check('C6add9', 0.2, false);
  expect(await check('G/B', 0.3)).not.toBe(inversion);
  await check('N.C.', 0.4, false);
  const final = await check('Am7', 0.5);
  expect(final).not.toBe(uncommon);

  // Release a decode after a seek away and verify it cannot replace the latest diagram.
  await page.evaluate(() => { document.documentElement.dataset.diagramDecode = 'hold'; });
  await page.getByRole('button', { name: 'Seek to 0.600 seconds' }).press('Enter');
  await expect(canvas).toHaveAttribute('data-active-chord', 'F7');
  await expect(page.locator('html')).toHaveAttribute('data-diagram-decode', 'pending');
  expect(await check('Am7', 0.5)).toBe(final);
  await page.evaluate(() => window.dispatchEvent(new Event('release-diagram')));
  const f7 = await check('F7', 0.6);
  expect(f7).not.toBe(final);
  expect(await check('Am7', 0.5)).toBe(final);

  await page.getByRole('tab', { name: 'Playback' }).click();
  await expect(canvas).toHaveAttribute('data-active-chord', 'Am7');
  await expect(canvas).toHaveAttribute('data-active-diagram', final ?? '');
  await page.getByRole('button', { name: 'Hide chord diagrams' }).press('Enter');
  await expect(canvas).not.toHaveAttribute('data-active-diagram', /.+/);
  await page.getByRole('button', { name: 'Show chord diagrams' }).press('Enter');
  await expect(canvas).toHaveAttribute('data-active-diagram', final ?? '');
});

test('presents a 16:9 tutorial frame with keyboard-only transport', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => {
    const context = CanvasRenderingContext2D.prototype;
    const { clearRect, fillText, lineTo, stroke, drawImage } = context;
    const lineX = new WeakMap<CanvasRenderingContext2D, number>();
    context.lineTo = function (x, y) {
      lineX.set(this, x);
      lineTo.call(this, x, y);
    };
    context.clearRect = function (...args) {
      this.canvas.dataset.chords = '';
      delete this.canvas.dataset.diagram;
      delete this.canvas.dataset.playhead;
      clearRect.apply(this, args);
    };
    context.fillText = function (...args) {
      const firstLabel = !this.canvas.dataset.chords;
      this.canvas.dataset.chords += `|${args[0]}`;
      if (firstLabel) this.canvas.dataset.activeChordX = String(args[1]);
      fillText.apply(this, args);
    };
    context.stroke = function (...args) {
      if (this.strokeStyle === '#ffd700' && this.lineWidth === 3) {
        this.canvas.dataset.playhead = String(lineX.get(this));
      }
      Reflect.apply(stroke, this, args);
    };
    context.drawImage = function (image, ...args) {
      if (image instanceof HTMLImageElement) {
        this.canvas.dataset.diagram = decodeURIComponent(image.src).match(/<tspan[^>]*>([^<]+)<\/tspan>/)?.[1];
      }
      Reflect.apply(drawImage, this, [image, ...args]);
    };
  });

  const tutorialAudio = Buffer.concat([wav.subarray(0, 44), Buffer.alloc(16_000 * 10)]);
  tutorialAudio.writeUInt32LE(tutorialAudio.length - 8, 4);
  tutorialAudio.writeUInt32LE(tutorialAudio.length - 44, 40);
  await page.goto('/');
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Tutorial backing track.wav',
    mimeType: 'audio/wav',
    buffer: tutorialAudio,
  });
  await page.getByLabel('Chord Data (Optional)').setInputFiles({
    name: 'tutorial.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      metadata: { songName: 'Tutorial chart' },
      chords: [
        { name: 'G', time: 0 }, { name: 'G/D', time: 0.9 }, { name: 'C', time: 1.7 },
        { name: 'Bm', time: 6.5 }, { name: 'Am', time: 7.4 },
      ],
    })),
  });
  await page.getByRole('tab', { name: 'Playback' }).click();
  await expect(page.getByRole('slider', { name: 'Seek recording' })).toBeEnabled();
  await page.getByRole('button', { name: 'Hide chord diagrams' }).click();

  const entry = page.getByRole('button', { name: 'Open tutorial recording view' });
  const stage = page.getByTestId('tutorial-recording-view');
  const canvas = stage.getByTestId('chord-overlay-canvas');
  const title = page.getByTestId('song-metadata-overlay');

  const originalMedia = await page.getByTestId('audio-player').elementHandle();
  await entry.click();
  await expect(stage).toBeFocused();
  expect(await stage.getByTestId('audio-player').evaluate((node, original) => node === original, originalMedia)).toBe(true);
  await expect(title).toHaveText('Tutorial chart');
  await expect(page.getByRole('tablist')).toBeHidden();
  await expect(page.getByTestId('playback-controls')).toBeHidden();
  await expect(page.getByRole('region', { name: 'Practice loop' })).toBeHidden();
  await expect(stage.getByTestId('video-container')).toHaveCSS('width', '1280px');
  await expect(stage.getByTestId('video-container')).toHaveCSS('height', '720px');
  await expect(canvas).toHaveAttribute('data-chords', '|G|G/D|Next|C|Bm|Am');
  await expect(canvas).toHaveAttribute('data-diagram', 'G');
  await expect(canvas).toHaveAttribute('data-playhead', '128');
  await expect(canvas).toHaveAttribute('data-active-chord-x', '128');

  await page.setViewportSize({ width: 640, height: 360 });
  await expect(stage.getByTestId('video-container')).toHaveCSS('width', '640px');
  await expect(stage.getByTestId('video-container')).toHaveCSS('height', '360px');
  await expect(canvas).toHaveAttribute('data-chords', '|G|G/D|Next|C');
  await expect(canvas).toHaveAttribute('data-active-chord-x', '64');
  await expect(canvas).toHaveAttribute('data-playhead', '64');

  await page.keyboard.press('ArrowRight');
  await expect(canvas).toHaveAttribute('data-chords', '|G/D|C|Next|Bm');
  await expect(canvas).toHaveAttribute('data-diagram', 'G/D');
  await expect(canvas).toHaveAttribute('data-playhead', '64');
  await expect(canvas).toHaveAttribute('data-active-chord-x', '64');
  await page.keyboard.press('ArrowLeft');
  await expect(canvas).toHaveAttribute('data-diagram', 'G');

  const audio = stage.getByTestId('audio-player');
  // Exercise native transport without depending on an audio output device in headless CI.
  await audio.evaluate((element: HTMLAudioElement) => { element.muted = true; });
  await expect(audio).toHaveJSProperty('seeking', false);
  await page.keyboard.press('Space');
  await expect(audio).toHaveJSProperty('paused', false);
  await page.keyboard.press('Space');
  await expect(audio).toHaveJSProperty('paused', true);
  await audio.evaluate((element: HTMLAudioElement) => { element.currentTime = 8; });
  await expect(canvas).toHaveAttribute('data-chords', '|Am');
  await page.keyboard.press('Escape');
  await expect(entry).toBeFocused();
  expect(await page.getByTestId('audio-player').evaluate((node, original) => node === original, originalMedia)).toBe(true);
  await expect(page.getByTestId('playback-controls')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show chord diagrams' })).toBeVisible();

  await page.getByRole('checkbox', { name: 'Show song title' }).uncheck();
  await entry.click();
  await expect(title).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(entry).toBeFocused();
});

test('shows chart tones outside the pentatonic scale across fretboard views and seeks', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/');
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Fretboard backing track.wav',
    mimeType: 'audio/wav',
    buffer: wav,
  });
  await page.getByLabel('Chord Data (Optional)').setInputFiles({
    name: 'fretboard.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      metadata: { key: 'C' },
      chords: [{ name: 'F', time: 0 }, { name: 'G/B', time: 0.8 }],
    })),
  });
  await page.getByRole('tab', { name: 'Playback' }).click();
  await expect(page.getByRole('heading', { name: 'TwangLab', exact: true })).toHaveCount(0);
  const videoFrame = page.getByTestId('video-container');
  await expect.poll(() => videoFrame.evaluate(element => element.getBoundingClientRect().top + window.scrollY))
    .toBeLessThan(85);
  await page.getByRole('button', { name: 'Show practice fretboard' }).click();
  const board = page.getByRole('region', { name: 'Practice fretboard settings', exact: true });
  const neck = videoFrame.getByRole('region', { name: 'Scrollable fretboard' });
  const legend = videoFrame.getByRole('group', { name: 'Fretboard legend' });
  await expect(legend.getByText('Current tone')).toBeVisible();
  await expect(legend.getByText('Next tone')).toBeVisible();
  await expect(legend.getByText('* Outside the selected scale')).toBeVisible();
  const currentF = neck.getByText('F, current Root, outside scale', { exact: true }).first();
  await expect(currentF).toBeAttached();
  await expect(neck.getByText('B, next Third, outside scale', { exact: true }).first()).toBeAttached();
  const frame = await videoFrame.boundingBox();
  const grid = await neck.boundingBox();
  expect(frame).not.toBeNull();
  expect(grid).not.toBeNull();
  if (!frame || !grid) throw new Error('The fretboard overlay must be visible in the video frame.');
  expect(grid.y - frame.y).toBeLessThan(32);
  expect(frame.y + frame.height - (grid.y + grid.height)).toBeGreaterThan(165);
  await expect.poll(() => page.getByTestId('playback-controls').evaluate(element => element.getBoundingClientRect().bottom))
    .toBeLessThanOrEqual(390);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(844);

  await board.getByRole('button', { name: 'CAGED' }).click();
  await board.getByRole('combobox', { name: 'Shape', exact: true }).selectOption('E');
  await expect(board.getByText('C major voicing')).toBeVisible();
  await expect(neck.getByText(/voicing note/).first()).toBeAttached();
  await expect(currentF).toBeAttached();

  await board.getByRole('button', { name: 'Triads' }).click();
  await board.getByRole('combobox', { name: 'Inversion' }).selectOption('1');
  await expect(board.getByText('Frets, low to high · 2–1–1')).toBeVisible();

  const layer = board.getByLabel('Show pentatonic notes');
  const extraE = neck.getByText(/^E, scale degree/);
  await expect(layer).not.toBeChecked();
  await expect(extraE).toHaveCount(0);
  await layer.check();
  await expect(extraE.first()).toBeAttached();
  await expect(neck.getByText(/voicing note/).first()).toBeAttached();
  await expect(neck.getByText('B, next Third, outside scale', { exact: true }).first()).toBeAttached();
  await layer.uncheck();
  await expect(extraE).toHaveCount(0);

  const slider = page.getByRole('slider', { name: 'Seek recording' });
  await expect(slider).toBeEnabled();
  await slider.press('End');
  await expect(neck.getByText(/B, current Third, outside scale/).first()).toBeAttached();
  await expect(neck.locator('[data-next="true"]')).toHaveCount(0);
  await expect(board.getByText('Frets, low to high · 4–3–3')).toBeVisible();
  await page.getByRole('button', { name: 'Open tutorial recording view' }).click();
  await expect(page.getByRole('region', { name: 'Scrollable fretboard' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(neck.getByText(/B, current Third, outside scale/).first()).toBeAttached();
});

test('scrolls generated Navigator tab with playback, seeks and loops', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => {
    const prototype = CanvasRenderingContext2D.prototype;
    const { drawImage, fillRect, lineTo, stroke } = prototype;
    const lineX = new WeakMap<CanvasRenderingContext2D, number>();
    prototype.lineTo = function (x, y) {
      lineX.set(this, x);
      lineTo.call(this, x, y);
    };
    prototype.stroke = function (...args) {
      if (this.canvas.dataset.testid === 'chord-overlay-canvas' && this.strokeStyle === '#ffd700' && this.lineWidth === 3) {
        this.canvas.dataset.playhead = String(lineX.get(this));
      }
      Reflect.apply(stroke, this, args);
    };
    prototype.drawImage = function (image, ...args) {
      if (this.canvas.dataset.testid === 'chord-overlay-canvas' && image instanceof HTMLImageElement && args.length === 4) {
        const name = decodeURIComponent(image.src).match(/<tspan[^>]*>([^<]+)<\/tspan>/)?.[1];
        if (args[0] + args[2] / 2 > this.canvas.width - 75) {
          this.canvas.dataset.nextFingering = name;
        } else {
          this.canvas.dataset.fingering = name;
          this.canvas.dataset.fingeringLeft = String(args[0]);
          this.canvas.dataset.fingeringTop = String(args[1]);
        }
      }
      Reflect.apply(drawImage, this, [image, ...args]);
    };
    prototype.fillRect = function (x, y, width, height) {
      if (this.canvas.dataset.testid === 'navigator-tab' && this.fillStyle === '#f8fafc' && width === 2) {
        this.canvas.dataset.playhead = String(x + width / 2);
      }
      fillRect.call(this, x, y, width, height);
    };
  });
  await page.goto('/');
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Navigator backing track.wav', mimeType: 'audio/wav', buffer: wav,
  });
  await page.getByLabel('Chord Data (Optional)').setInputFiles({
    name: 'navigator.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      metadata: { key: 'C' },
      chords: [{ name: 'F', time: 0 }, { name: 'G/B', time: 0.8 }, { name: 'C', time: 1.6 }],
    })),
  });
  await page.getByRole('tab', { name: 'Playback' }).click();
  await page.getByRole('button', { name: 'Show practice fretboard' }).click();
  await page.getByRole('checkbox', { name: 'Show Navigator practice tab' }).check();

  const navigator = page.getByRole('region', { name: 'Navigator practice tab' });
  await expect(navigator.getByText('Navigator', { exact: true })).toBeVisible();
  const tab = navigator.getByTestId('navigator-tab');
  await expect.poll(() => page.getByTestId('video-container').evaluate(frame => {
    const tabCanvas = frame.querySelector<HTMLCanvasElement>('[data-testid="navigator-tab"]');
    const chordCanvas = frame.querySelector<HTMLCanvasElement>('[data-testid="chord-overlay-canvas"]');
    if (!tabCanvas?.dataset.playhead || !chordCanvas?.dataset.playhead) return Infinity;
    const tabX = Number(tabCanvas.dataset.playhead) + tabCanvas.getBoundingClientRect().left;
    const chordX = Number(chordCanvas.dataset.playhead) + chordCanvas.getBoundingClientRect().left;
    return Math.abs(tabX - chordX);
  })).toBeLessThan(1);
  const chordCanvas = page.getByTestId('chord-overlay-canvas');
  await expect(chordCanvas).toHaveAttribute('data-fingering', 'F');
  await expect(chordCanvas).toHaveAttribute('data-next-fingering', 'G/B');
  await expect.poll(() => page.getByTestId('video-container').evaluate(frame => {
    const tabCanvas = frame.querySelector<HTMLCanvasElement>('[data-testid="navigator-tab"]');
    const diagramCanvas = frame.querySelector<HTMLCanvasElement>('[data-testid="chord-overlay-canvas"]');
    if (!tabCanvas || !diagramCanvas?.dataset.fingeringLeft) return false;
    return tabCanvas.getBoundingClientRect().right
      < diagramCanvas.getBoundingClientRect().left + Number(diagramCanvas.dataset.fingeringLeft);
  })).toBe(true);
  const picture = () => tab.evaluate((element: HTMLCanvasElement) => element.toDataURL());
  const audio = page.getByTestId('audio-player');
  await expect(page.getByRole('slider', { name: 'Seek recording' })).toBeEnabled();
  await audio.evaluate((element: HTMLAudioElement) => { element.muted = true; });
  const seek = (time: number) => audio.evaluate(async (element: HTMLAudioElement, seconds) => {
    if (element.currentTime === seconds && !element.seeking) return;
    await new Promise<void>(resolve => {
      element.addEventListener('seeked', () => resolve(), { once: true });
      element.currentTime = seconds;
    });
  }, time);

  await seek(0.2);
  const start = await picture();
  await page.getByRole('button', { name: 'Set A', exact: true }).click();
  await seek(1.2);
  await expect(chordCanvas).toHaveAttribute('data-fingering', 'G/B');
  await expect(chordCanvas).toHaveAttribute('data-next-fingering', 'C');
  await expect.poll(picture).not.toBe(start);
  await page.getByRole('button', { name: 'Set B', exact: true }).click();
  await page.getByRole('button', { name: 'Loop', exact: true }).click();
  await page.getByRole('combobox', { name: 'Speed' }).selectOption('0.75');
  await expect(audio).toHaveJSProperty('playbackRate', 0.75);
  await seek(0.95);
  await audio.evaluate((element: HTMLAudioElement) => {
    element.addEventListener('seeking', () => {
      element.dataset.loopedTo = element.currentTime.toFixed(2);
    }, { once: true });
  });
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(async () => Math.abs(Number(await audio.getAttribute('data-looped-to') ?? Infinity) - 0.2))
    .toBeLessThan(0.15);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await seek(0.2);
  await expect.poll(picture).toBe(start);

  await page.getByRole('combobox', { name: 'Exercise' }).selectOption('roots');
  await expect.poll(picture).not.toBe(start);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => page.getByTestId('video-container').evaluate(frame => {
    const panel = frame.querySelector('.practice-navigator');
    const canvas = frame.querySelector<HTMLCanvasElement>('[data-testid="chord-overlay-canvas"]');
    if (!panel || !canvas?.dataset.fingeringTop) return Infinity;
    const canvasRect = canvas.getBoundingClientRect();
    const imageTop = canvasRect.top + Number(canvas.dataset.fingeringTop) * canvasRect.height / canvas.height;
    const panelRect = panel.getBoundingClientRect();
    const scaleY = canvasRect.height / canvas.height;
    const centeredImageTop = panelRect.top + (panelRect.height - 96 * scaleY) / 2 + (72 - 44 * 1.15) * scaleY;
    return Math.abs(imageTop - centeredImageTop);
  })).toBeLessThan(1);
  await page.getByRole('button', { name: 'Open tutorial recording view' }).click();
  await expect(navigator).toHaveCount(0);
});

test('Navigator keeps full guidance until the player opts into answering', async ({ page }) => {
  // Exercise the real guide scheduler and Web Audio nodes without needing an
  // output device. Headless browsers can leave a live context suspended.
  await page.addInitScript(() => {
    class GuideContext extends OfflineAudioContext {
      constructor() { super(1, 44100, 44100); }
      override get state(): AudioContextState { return 'running'; }
      override get currentTime() { return performance.now() / 1000; }
      override resume() { return Promise.resolve(); }
      close() { return Promise.resolve(); }
    }
    Object.defineProperty(window, 'AudioContext', { value: GuideContext });

    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      const data = document.documentElement.dataset;
      data.guideAttacks = String(Number(data.guideAttacks ?? 0) + 1);
      start.call(this, when);
    };
  });
  const attacks = () => page.evaluate(() => Number(document.documentElement.dataset.guideAttacks ?? 0));
  await page.goto('/');
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Turns.wav', mimeType: 'audio/wav', buffer: wav,
  });
  await page.getByLabel('Chord Data (Optional)').setInputFiles({
    name: 'turns.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([{ name: 'F', time: 0 }, { name: 'G', time: 1 }])),
  });
  await expect(page.getByText('2 chords loaded')).toBeVisible();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.getByRole('tab', { name: 'Playback' }).click();
  await button('Show practice fretboard').click();
  await page.getByLabel('Show Navigator practice tab').check();
  const turns = page.getByLabel('Call and response');
  const tab = page.getByTestId('navigator-tab');
  const audio = page.getByTestId('audio-player');
  await expect(turns).toHaveValue('off');
  await expect(page.getByLabel('Offbeat pickups')).not.toBeChecked();
  await turns.selectOption('full');
  await expect(page.getByText(/turn on Loop to take turns/)).toBeVisible();
  // The scrolling test above exercises native playback. Here we step the
  // media clock so neither the decoder nor a slow worker can skip a turn.
  await expect(page.getByRole('slider', { name: 'Seek recording' })).toBeEnabled();
  await audio.evaluate((el: HTMLAudioElement) => {
    let paused = true;
    Object.defineProperties(el, {
      readyState: { value: HTMLMediaElement.HAVE_ENOUGH_DATA },
      currentTime: { value: 0, writable: true },
      paused: { get: () => paused },
      play: { value: async () => {
        paused = false;
        el.dispatchEvent(new Event('play'));
        el.dispatchEvent(new Event('playing'));
      } },
      pause: { value: () => {
        paused = true;
        el.dispatchEvent(new Event('pause'));
      } },
    });
  });
  const advanceTo = (time: number) => audio.evaluate((el: HTMLAudioElement, seconds) => {
    el.currentTime = seconds;
    el.dispatchEvent(new Event('timeupdate'));
  }, time);

  await button('Set A').click();
  await advanceTo(1.6);
  await button('Set B').click();
  await button('Loop').click();
  await advanceTo(0);
  const call = page.getByText('Call', { exact: true });
  await expect(call).toBeVisible();
  await page.getByLabel('Mute guide tone').uncheck();
  await button('Play').click();
  await expect.poll(attacks).toBeGreaterThan(0);
  await advanceTo(1.6);
  await expect(page.getByText('Your turn', { exact: true })).toBeVisible();
  await expect(audio).toHaveJSProperty('currentTime', 0);
  const firstPass = await attacks();

  await advanceTo(0.2);
  await expect(tab).toHaveAttribute('aria-label', /Upcoming connecting note/);
  await turns.selectOption('targets');
  await expect(tab).toHaveAttribute('aria-label', /Upcoming chord target/);
  await turns.selectOption('ear');
  await expect(tab).toHaveAttribute('aria-label', /No upcoming notes/);
  // With the notes visible, silence must come from the turn, not an empty tab.
  await turns.selectOption('full');
  await advanceTo(1);
  await expect(tab).toHaveAttribute('aria-label', /Upcoming chord target/);
  await button('Pause').click();
  await button('Play').click();
  await expect(audio).toHaveJSProperty('paused', false);
  expect(await attacks()).toBe(firstPass);

  await turns.selectOption('ear');
  await advanceTo(1.6);
  await expect(call).toBeVisible();
  await expect(tab).toHaveAttribute('aria-label', /Upcoming chord target/);
  await expect.poll(attacks).toBeGreaterThan(firstPass);
  await button('Pause').click();
  await turns.selectOption('off');
  await expect(page.getByText('Navigator', { exact: true })).toBeVisible();
});

async function openTurnaround(page: Page) {
  const backing = Buffer.concat([wav.subarray(0, 44), Buffer.alloc(16000 * 8)]);
  backing.writeUInt32LE(backing.length - 8, 4);
  backing.writeUInt32LE(backing.length - 44, 40);
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      document.body.dataset.tones = (document.body.dataset.tones ?? '') + Math.round(this.frequency.value) + ' ';
      start.call(this, when);
    };
  });
  await page.goto('/');
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Blues.wav', mimeType: 'audio/wav', buffer: backing,
  });
  await page.getByLabel('Chord Data (Optional)').setInputFiles({
    name: 'changes.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([{ name: 'Am7', time: 1 }, { name: 'E7', time: 2.6 }, { name: 'Am7', time: 4.2 }])),
  });
  await expect(page.getByText('3 chords loaded')).toBeVisible();
  await page.getByRole('tab', { name: 'Playback' }).click();
}

test('repeats a guided slide without another pick at the destination', async ({ page }) => {
  await openTurnaround(page);
  await page.getByText('Learn the A minor turnaround').click();
  await expect(page.getByLabel('Variation')).toHaveValue('Picked');
  await page.getByLabel('Variation').selectOption('Slide');
  await page.getByLabel('Mute guide tone').uncheck();
  await page.getByText('Present Navigator').click();
  await page.keyboard.press('Space');
  const phrase = '220 262 330 330 415 494 440 ';
  await expect.poll(() => page.locator('body').getAttribute('data-tones'), { timeout: 12000 })
    .toBe(phrase.repeat(2));
  await expect(page.getByRole('status')).toHaveText('Slide');
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Variation')).toHaveValue('Slide');
});

test('presents Navigator, keeps the selected lick and restores practice choices', async ({ page }) => {
  await openTurnaround(page);
  await page.getByText('Show practice fretboard').click();
  await page.getByLabel('Show Navigator practice tab').check();
  await page.getByLabel('Exercise').selectOption('roots');
  const present = page.getByRole('button', { name: 'Present Navigator' });
  await present.click();
  const stage = page.getByTestId('tutorial-recording-view');
  await expect(stage.getByText('Follow roots')).toBeVisible();
  await expect(stage.getByTestId('song-metadata-overlay')).toHaveText('Blues');
  await page.keyboard.press('Escape');
  await page.getByLabel('Show song title').uncheck();
  await page.getByText('Learn the A minor turnaround').click();
  await expect(page.getByLabel('Variation').locator('option')).toHaveText(['Picked', 'Offbeat', 'Slide', 'Bend']);
  await page.getByLabel('Variation').selectOption('Bend');
  await page.getByRole('combobox', { name: /Speed/ }).selectOption('0.75');
  await expect(page.getByText(/Guide silent/)).toBeVisible();
  await page.getByLabel('Mute guide tone').uncheck();
  const audio = await page.getByTestId('audio-player').elementHandle();
  await present.press('Enter');
  await expect(stage.getByTestId('song-metadata-overlay')).toHaveCount(0);
  await expect(stage.getByRole('button')).toHaveCount(0);
  for (const width of [1280, 1920, 800]) {
    const height = width * 9 / 16;
    await page.setViewportSize({ width, height });
    await expect.poll(() => stage.getByTestId('video-container').boundingBox()).toEqual({ x: 0, y: 0, width, height });
    await expect(stage.getByText(/High E/)).toBeVisible();
  }
  await page.keyboard.press('Space');
  const turn = stage.getByRole('status');
  const phrase = '220 262 294 330 415 494 440 ';
  await expect.poll(() => page.locator('body').getAttribute('data-tones'), { timeout: 15000 })
    .toBe(phrase.repeat(2));
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Escape');
  await expect(present).toBeFocused();
  await present.press('Enter');
  await expect(turn).toHaveText('Bend');
  expect(await audio?.evaluate(el => el.isConnected && (el as HTMLMediaElement).playbackRate)).toBe(0.75);
  await page.keyboard.press('Escape');
  await page.getByText('Return to my practice settings').click();
  await expect(page.getByLabel('Exercise')).toHaveValue('roots');
  await page.getByLabel('Exercise').selectOption('connect');
  await expect(page.getByLabel('Mute guide tone')).toBeChecked();
});

test('jumps to a song study and presents the written part', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Study.wav', mimeType: 'audio/wav', buffer: wav,
  });
  await page.getByLabel('Chord Data (Optional)').setInputFiles({
    name: 'study.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      chords: [{ name: 'Am7', time: 0 }, { name: 'E7', time: 1 }],
      study: {
        beats: [0, 0.5, 1, 1.5],
        sections: [{ time: 0, cue: 'Start' }, { time: 1, cue: 'Find the third' }],
        notes: [
          { time: 1.1, string: 2, fret: 9, duration: 0.55, target: true },
          { time: 1.7, string: 1, fret: 5, duration: 0.2, target: true },
        ],
      },
    })),
  });
  await expect(page.getByText('2 chords loaded')).toBeVisible();
  await page.getByRole('tab', { name: 'Playback' }).click();
  await page.getByText('Play song study').click();
  await page.getByLabel('Mute guide tone').check();
  await page.getByText('Offline video export').click();
  await expect(page.getByText(/Save the chart with the guide muted/)).toBeVisible();
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save render chart' }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toMatch(/-study\.json$/);
  const saved = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(saved.performance.guidePercent).toBe(0);
  expect(saved.study.notes[0]).toMatchObject({ string: 2, fret: 9, time: 1.1 });
  expect(saved.chords[1].name).toBe('E7');
  await page.getByRole('combobox', { name: /Jump to/ }).selectOption({ label: 'Find the third' });
  await page.getByText('Present Navigator').click();
  const stage = page.getByTestId('tutorial-recording-view');
  await expect(page.getByText('Offline video export')).toBeHidden();
  await expect(stage.getByText('Find the third')).toBeVisible();
  await expect(stage.getByText('Next · String 2 · Fret 9')).toBeVisible();
  const seek = (time: number) => stage.getByTestId('audio-player').evaluate(
    (audio: HTMLAudioElement, seconds) => { audio.currentTime = seconds; }, time);
  await seek(1.45);
  await expect(stage.getByText('Now · String 2 · Fret 9')).toBeVisible();
  await seek(1.675);
  await expect(stage.getByText('Next · String 1 · Fret 5')).toBeVisible();
  await seek(1.75);
  await expect(stage.getByText('Now · String 1 · Fret 5')).toBeVisible();
  await seek(1.2);
  await expect(stage.getByText('Now · String 2 · Fret 9')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByText('Close song study').click();
  await expect(page.getByText('Show practice fretboard')).toBeVisible();
});

test.describe('Leave Four Open guide', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      // Hold only the first resume. A retry can succeed before it fails.
      const resume = AudioContext.prototype.resume;
      AudioContext.prototype.resume = function () {
        AudioContext.prototype.resume = resume;
        return new Promise<void>((_, reject) => {
          window.addEventListener('deny-guide', () => reject(new Error('Audio blocked')), { once: true });
        });
      };
    });
    await page.goto('/');
    await page.getByLabel('Song File (Audio/Video)').setInputFiles({
      name: 'Study.wav', mimeType: 'audio/wav', buffer: wav,
    });
    await page.getByLabel('Chord Data (Optional)').setInputFiles(resolve(__dirname, '../../../docs/fixtures/leave-four-open.json'));
    await page.getByRole('tab', { name: 'Playback' }).click();
    await page.getByText('Play song study').click();
    await page.getByLabel('Mute guide tone').uncheck();
    await page.getByLabel('Guide volume').fill('55');
  });

  test('an earlier rejection cannot mute a successful retry or its export', async ({ page }) => {
    const mute = page.getByLabel('Mute guide tone');
    await mute.check();
    await mute.uncheck();
    await page.evaluate(() => window.dispatchEvent(new Event('deny-guide')));
    await page.getByText('Offline video export').click();
    await expect(page.getByText(/Save the chart with the guide at 55%/)).toBeVisible();
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save render chart' }).click();
    const saved = JSON.parse(await readFile(await (await pending).path(), 'utf8'));
    const source = await readFile(resolve(__dirname, '../../../docs/fixtures/leave-four-open.json'), 'utf8');
    expect(saved).toEqual({ ...JSON.parse(source), performance: { guidePercent: 55 } });
    await expect(mute).not.toBeChecked();
    await expect(page.getByText('Guide audio could not start.')).toBeHidden();
  });

  test('a closed study cannot report an error in a reopened study', async ({ page }) => {
    await page.getByText('Close song study').click();
    await page.evaluate(() => window.dispatchEvent(new Event('deny-guide')));
    await page.getByText('Play song study').click();
    await expect(page.getByLabel('Mute guide tone')).toBeChecked();
    await expect(page.getByLabel('Guide volume')).toHaveValue('35');
    await expect(page.getByText('Guide audio could not start.')).toBeHidden();
  });

  test('a failed start mutes at the latest volume and permits retry', async ({ page }) => {
    await page.evaluate(() => window.dispatchEvent(new Event('deny-guide')));
    const error = page.getByText('Guide audio could not start.');
    await expect(error).toBeVisible();
    const mute = page.getByLabel('Mute guide tone');
    await expect(mute).toBeChecked();
    await expect(page.getByLabel('Guide volume')).toHaveValue('55');
    await mute.uncheck();
    await expect(error).toBeHidden();
    await expect(page.getByLabel('Guide volume')).toHaveValue('55');
  });
});

async function openLeaveFourOpen(page: Page) {
  await page.goto('/');
  const audio = Buffer.concat([wav, Buffer.alloc(233 * 16000)]);
  audio.writeUInt32LE(audio.length - 8, 4);
  audio.writeUInt32LE(audio.length - 44, 40);
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Study.wav', mimeType: 'audio/wav', buffer: audio,
  });
  await page.getByLabel('Chord Data (Optional)').setInputFiles(resolve(__dirname, '../../../docs/fixtures/leave-four-open.json'));
  await page.getByRole('tab', { name: 'Playback' }).click();
}

test('Leave Four Open whole-neck cues follow seeks while presenting', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openLeaveFourOpen(page);
  await page.getByText('Show practice fretboard').click();
  await page.getByLabel('Show Navigator practice tab').check();
  await page.getByLabel('Navigator position').selectOption('whole-neck');
  await page.getByText('Present Navigator').click();
  const stage = page.getByTestId('tutorial-recording-view');
  const seek = (time: number) => stage.getByTestId('audio-player').evaluate(
    (el: HTMLAudioElement, t) => { el.currentTime = t; }, time);
  await seek(27);
  await expect(stage.getByText('Next · Frets 4–8')).toBeVisible();
  await expect(stage.getByRole('img', { name: /Am6 .*Frets 0–4/ })).toBeVisible();
  await seek(30);
  await expect(stage.getByRole('img', { name: /Am7 .*Frets 4–8/ })).toBeVisible();
  await seek(22);
  await expect(stage.getByText('Frets 0–4', { exact: true })).toBeVisible();
});

test('Navigator keeps the Leave Four Open tab prominent through the E7 shift', async ({ page }) => {
  await openLeaveFourOpen(page);
  await page.getByText('Play song study').click();
  await page.getByRole('combobox', { name: /Jump to/ }).selectOption({ label: 'Shift • Same E on G string 9' });
  await page.getByText('Present Navigator').click();
  const stage = page.getByTestId('tutorial-recording-view');
  const player = stage.getByTestId('audio-player');
  // Some decoders round a paused seek just before the chord boundary.
  await expect.poll(() => player.evaluate((audio: HTMLAudioElement) => audio.currentTime)).toBeCloseTo(57.87, 1);
  await player.evaluate((audio: HTMLAudioElement) => { audio.currentTime = 58; });
  await expect(stage.getByRole('img', { name: /Am7 A C E → E7 E G♯ B.*Frets 5–9/ })).toBeVisible();
  await stage.getByTestId('audio-player').evaluate((audio: HTMLAudioElement) => { audio.currentTime = 61; });
  await expect(stage.getByText('G♯ is the major third of E7')).toBeVisible();
  await expect(stage.getByRole('img', { name: /E7 E G♯ B → Am7 A C E.*outside/ })).toBeVisible();
  for (const width of [1920, 1024, 800, 560]) {
    const height = width * 9 / 16;
    await page.setViewportSize({ width, height });
    await expect.poll(async () => (await stage.getByTestId('navigator-tab').boundingBox())?.height ?? 0)
      .toBeGreaterThan(height * 0.45);
    await expect(stage.getByText('Now · String 2 · Fret 9')).toBeVisible({ visible: width > 600 });
    const box = await stage.getByTestId('navigator-tab').boundingBox();
    expect((box?.y ?? height) + (box?.height ?? height)).toBeLessThanOrEqual(height);
  }
});

test('demo changes leave the selected recording and saved speed intact', async ({ libraryPage: page }) => {
  await page.goto('/');
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Personal.wav', mimeType: 'audio/wav', buffer: wav,
  });
  await page.getByRole('button', { name: 'Open playback' }).click();
  const speed = page.getByRole('combobox', { name: 'Speed' });
  await speed.selectOption('0.9');
  await expect(page.getByText('Speed: Saved to Song library.')).toBeVisible();
  await page.getByRole('tab', { name: 'Setup' }).click();
  await page.getByRole('button', { name: 'Play demo' }).click();
  await speed.selectOption('0.75');
  await page.getByRole('button', { name: 'Clear loop' }).click();
  await expect(page.getByText('Loop: Changed for this session only.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Playback' }).click();
  await expect(speed).toHaveValue('0.9');
  await page.reload();
  const songs = page.getByRole('region', { name: 'Song library' });
  await expect(songs.getByRole('button')).toHaveCount(1);
  await songs.getByRole('button', { name: 'Open Personal.wav' }).click();
  await expect(speed).toHaveValue('0.9');
});

test('imports, loops and saves the four-string bass study', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  const audio = Buffer.concat([wav, Buffer.alloc(32000)]);
  audio.writeUInt32LE(audio.length - 8, 4);
  audio.writeUInt32LE(audio.length - 44, 40);
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Crossing.wav', mimeType: 'audio/wav', buffer: audio,
  });
  const chart = resolve(__dirname, '../../../docs/fixtures/bass-crossing.json');
  await page.getByLabel('Chord Data (Optional)').setInputFiles(chart);
  await expect(page.getByText('2 chords loaded')).toBeVisible();
  await page.getByRole('tab', { name: 'Playback' }).click();
  await page.getByText('Play song study').click();
  await expect(page.getByText('Bass study', { exact: true })).toBeVisible();
  await page.getByLabel('Mute guide tone').uncheck();
  const tab = page.getByTestId('navigator-tab');
  await expect(tab).toHaveAccessibleName(/Playing chord target on string 4, fret 0/);
  const player = page.getByTestId('audio-player');
  await page.getByRole('button', { name: 'Set A', exact: true }).click();
  await page.getByRole('combobox', { name: /Jump to/ }).selectOption({ label: 'Return from G' });
  await expect(tab).toHaveAccessibleName(/Playing chord target on string 1, fret 0/);
  await page.getByRole('button', { name: 'Set B', exact: true }).click();
  await page.getByRole('button', { name: 'Loop', exact: true }).click();
  for (const rate of [1, 0.75]) {
    if (rate !== 1) await page.getByRole('combobox', { name: 'Speed' }).selectOption(String(rate));
    await expect(player).toHaveJSProperty('playbackRate', rate);
    await player.evaluate(async (el: HTMLAudioElement) => {
      await new Promise<void>(done => {
        el.addEventListener('seeked', () => done(), { once: true });
        el.currentTime = 1.6;
      });
      el.dataset.loopedTo = '';
      el.addEventListener('seeking', () => { el.dataset.loopedTo = String(el.currentTime); }, { once: true });
    });
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect.poll(async () => Number(await player.getAttribute('data-looped-to') || Infinity)).toBeLessThan(0.15);
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
  }
  await page.getByText('Offline video export').click();
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save render chart' }).click();
  const saved = JSON.parse(await readFile(await (await pending).path(), 'utf8'));
  expect(saved.study).toEqual(JSON.parse(await readFile(chart, 'utf8')).study);
});
