import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { wav } from './library-fixture';

test('reviews a local isolated bass line, fixes a position and exports a separate revision', async ({ page }) => {
  test.setTimeout(60000);
  const file = { name: 'solo.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav) };
  for (let i = 0; i < 16000; i++) {
    if (i < 3200 || (i >= 4000 && i < 7200)) {
      file.buffer.writeInt16LE(Math.round(15000 * Math.sin(2 * Math.PI * 55 * i / 8000)), 44 + i * 2);
    }
  }
  await page.goto('/');
  await page.getByTestId('song-file-input').setInputFiles(file);
  await page.getByRole('tab', { name: 'Playback' }).click();
  await page.getByText('Transcribe isolated bass').click();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const stem = page.getByLabel('Isolated bass WAV');
  const shorter = wav.subarray(0, 16044);
  const shortWav = Buffer.from(shorter);
  shortWav.writeUInt32LE(shortWav.length - 8, 4);
  shortWav.writeUInt32LE(shortWav.length - 44, 40);
  await stem.setInputFiles({ ...file, name: 'short.wav', buffer: shortWav });
  await button('Analyse bass WAV').click();
  await expect(page.getByText(/Match the recording length/)).toBeVisible();
  await stem.setInputFiles({ ...file, buffer: wav });
  await button('Analyse bass WAV').click();
  await expect(page.getByText(/No clear bass notes/)).toBeVisible();
  await stem.setInputFiles([]);
  await button('Use recording as bass stem').click();
  await expect(page.getByText(/2 suggested notes/)).toBeVisible();
  await button('Review bass suggestions').click();
  await button('0.000s · A0 · 0.400s').click();
  await page.getByRole('combobox', { name: 'String', exact: true }).selectOption('4');
  await page.getByLabel('Fret', { exact: true }).fill('5');
  await button('Update note').click();
  await button('Preview original').click();
  await expect(button('0.000s · A0 · 0.400s')).toBeVisible();
  await button('Return to edits').click();
  await page.getByLabel('I reviewed timing and positions').check();
  const downloading = page.waitForEvent('download');
  await button('Save bass revision').click();
  const chart = JSON.parse(await readFile(await (await downloading).path(), 'utf8'));
  expect(chart.study.notes).toEqual([
    { time: 0, duration: 0.4, string: 4, fret: 5, target: false },
    { time: 0.5, duration: 0.4, string: 3, fret: 0, target: false },
  ]);
});
