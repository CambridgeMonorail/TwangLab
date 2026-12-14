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
  await chord.fill('E7');
  await chord.press('Tab');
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
  await chord.fill('Am7');
  await chord.press('Tab');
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
