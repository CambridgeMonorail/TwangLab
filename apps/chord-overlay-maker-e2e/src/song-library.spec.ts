import { test as base, expect, webkit, type Page } from '@playwright/test';

// Two seconds of silent 8 kHz mono PCM, generated in memory.
const wav = Buffer.concat([
  Buffer.from('52494646247d000057415645666d74201000000001000100401f0000803e00000200100064617461007d0000', 'hex'),
  Buffer.alloc(32000),
]);

const test = base.extend<{ libraryPage: Page }>({
  libraryPage: async ({ browserName, baseURL, page }, use) => {
    if (browserName !== 'webkit') {
      await use(page);
      return;
    }
    // Headless WebKit needs a disk-backed profile to store Blobs in IndexedDB.
    // An empty profile path creates a temporary profile isolated from user data.
    const context = await webkit.launchPersistentContext('', { baseURL });
    try {
      await use(context.pages()[0]);
    } finally {
      await context.close();
    }
  },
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
    const { clearRect, fillText, stroke, drawImage } = context;
    context.clearRect = function (...args) {
      this.canvas.dataset.chords = '';
      delete this.canvas.dataset.diagram;
      delete this.canvas.dataset.playhead;
      clearRect.apply(this, args);
    };
    context.fillText = function (...args) {
      this.canvas.dataset.chords += `|${args[0]}`;
      fillText.apply(this, args);
    };
    context.stroke = function (...args) {
      if (this.strokeStyle === '#ffd700' && this.lineWidth === 3) {
        this.canvas.dataset.playhead = 'visible';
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
      chords: [{ name: 'G', time: 0 }, { name: 'G/D', time: 0.9 }, { name: 'C', time: 1.7 }],
    })),
  });
  await page.getByRole('tab', { name: 'Playback' }).click();
  await expect(page.getByRole('slider', { name: 'Seek recording' })).toBeEnabled();
  await page.getByRole('button', { name: 'Hide chord diagrams' }).click();

  const entry = page.getByRole('button', { name: 'Open tutorial recording view' });
  const stage = page.getByTestId('tutorial-recording-view');
  const canvas = stage.getByTestId('chord-overlay-canvas');
  const title = page.getByTestId('song-metadata-overlay');

  await entry.click();
  await expect(stage).toBeFocused();
  await expect(title).toHaveText('Tutorial chart');
  await expect(page.getByRole('tablist')).toBeHidden();
  await expect(page.getByTestId('playback-controls')).toBeHidden();
  await expect(page.getByRole('region', { name: 'Practice loop' })).toBeHidden();
  await expect(stage.getByTestId('video-container')).toHaveCSS('width', '1280px');
  await expect(stage.getByTestId('video-container')).toHaveCSS('height', '720px');
  await expect(canvas).toHaveAttribute('data-chords', '|G|G/D|Next');
  await expect(canvas).toHaveAttribute('data-diagram', 'G');
  await expect(canvas).toHaveAttribute('data-playhead', 'visible');

  await page.keyboard.press('ArrowRight');
  await expect(canvas).toHaveAttribute('data-chords', '|G/D|C|Next');
  await expect(canvas).toHaveAttribute('data-diagram', 'G/D');
  await expect(canvas).toHaveAttribute('data-playhead', 'visible');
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
  await page.keyboard.press('Escape');
  await expect(entry).toBeFocused();
  await expect(page.getByTestId('playback-controls')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show chord diagrams' })).toBeVisible();

  await page.getByRole('checkbox', { name: 'Show song title' }).uncheck();
  await entry.click();
  await expect(title).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(entry).toBeFocused();
});
