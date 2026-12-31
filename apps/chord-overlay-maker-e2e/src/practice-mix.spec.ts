import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { wav } from './library-fixture';

function stem(name: string, hz: number) {
  const buffer = Buffer.concat([wav, Buffer.alloc(32000)]);
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.writeUInt32LE(buffer.length - 44, 40);
  for (let i = 0; i < 32000; i++) {
    const fade = Math.min(1, (31999 - i) / 4000);
    buffer.writeInt16LE(Math.round(6000 * fade * Math.sin(2 * Math.PI * hz * i / 8000)), 44 + 2 * i);
  }
  return { name, mimeType: 'audio/wav', buffer };
}

test('switches an aligned bass during slowed loops and saves only the stereo backing', async ({ page }) => {
  test.setTimeout(60000);
  const band = stem('band.wav', 400), extra = stem('keys.wav', 800), bass = stem('bass.wav', 55);
  await page.goto('/');
  await page.getByTestId('song-file-input').setInputFiles(band);
  await page.getByTestId('chord-data-input').setInputFiles(resolve(__dirname, '../../../docs/fixtures/bass-crossing.json'));
  await expect(page.getByText('2 chords loaded')).toBeVisible();
  await page.getByRole('tab', { name: 'Playback' }).click();
  await page.getByText('Play song study').click();
  const guide = page.getByLabel('Mute guide tone');
  await guide.uncheck();
  await page.getByText(/Practice mix ·/).click();
  const input = page.getByLabel('Your part (WAV)');
  await input.setInputFiles({ ...bass, buffer: wav });
  await page.getByRole('button', { name: 'Prepare practice mix' }).click();
  await expect(page.getByText(/same sample rate and length/)).toBeVisible();
  await input.setInputFiles(bass);
  await page.getByLabel(/Extra backing stems/).setInputFiles(extra);
  await page.getByRole('button', { name: 'Prepare practice mix' }).click();
  const mode = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(mode('Demonstration')).toHaveAttribute('aria-pressed', 'true');
  await expect(guide).toBeChecked();
  await expect(guide).toBeDisabled();
  const player = page.getByTestId('audio-player');
  await expect(player).toHaveJSProperty('duration', 4);
  const src = await player.getAttribute('src');
  await mode('Set A').click();
  await page.getByRole('combobox', { name: /Jump to/ }).selectOption({ label: 'Return from G' });
  await expect(page.getByTestId('navigator-tab')).toHaveAccessibleName(/string 1, fret 0/);
  await mode('Set B').click();
  await mode('Loop').click();
  await page.getByRole('combobox', { name: 'Speed' }).selectOption('0.75');
  await player.evaluate(el => {
    el.addEventListener('practice-loop-wrap', () => { el.dataset.wrapped = 'yes'; });
  });
  await mode('Play').click();
  await expect(player).toHaveAttribute('data-wrapped', 'yes', { timeout: 12000 });
  await player.evaluate((el: HTMLAudioElement) => {
    el.addEventListener('seeking', () => {
      // Only a natural two-second loop return to A is expected.
      if (el.currentTime > 0.15) el.dataset.jumped = 'yes';
    });
    el.addEventListener('loadstart', () => { el.dataset.jumped = 'yes'; });
    el.dataset.wrapped = '';
  });
  for (const name of ['Quieter part', 'Backing only', 'Demonstration']) {
    await mode(name).click();
    await expect(mode(name)).toHaveAttribute('aria-pressed', 'true');
    await expect(player).toHaveAttribute('src', src ?? '');
    await expect(player).toHaveJSProperty('paused', false);
    await expect(player).toHaveJSProperty('playbackRate', 0.75);
    await expect(guide).toBeChecked();
    if (name === 'Backing only') {
      await expect(guide).toBeEnabled();
      await guide.uncheck();
    } else await expect(guide).toBeDisabled();
  }
  await expect(player).toHaveAttribute('data-wrapped', 'yes', { timeout: 12000 });
  await expect(player).not.toHaveAttribute('data-jumped', 'yes');
  await mode('Pause').click();
  const pending = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Save stereo backing' }).click();
  const output = await readFile(await (await pending).path());
  expect(output.length).toBe(44 + 32000 * 6);
  expect(output.readUInt32LE(24)).toBe(8000);
  expect(output.readUInt16LE(22)).toBe(2);
  // Compare every frame, including the three anchor windows and the fade.
  let error = 0;
  for (let i = 0; i < 32000; i++) {
    const expected = (band.buffer.readInt16LE(44 + i * 2) + extra.buffer.readInt16LE(44 + i * 2)) / 32768;
    for (const offset of [44, 47]) {
      error = Math.max(error, Math.abs(output.readIntLE(offset + i * 6, 3) / 8388607 - expected));
    }
  }
  // PCM16 decoders differ in positive full scale (32767 vs 32768).
  // Bound the entire residual by one input quantisation step.
  expect(error).toBeLessThan(1 / 32768);
  await mode('Return to original').click();
  await expect(player).not.toHaveAttribute('src', src ?? '');
  await expect(guide).toBeEnabled();
});
