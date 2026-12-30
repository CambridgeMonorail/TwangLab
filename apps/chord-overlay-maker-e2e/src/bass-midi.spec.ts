import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { wav } from './library-fixture';

test('auditions a local bass part and saves source and recording times separately', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('song-file-input').setInputFiles({ name: 'reference.wav', mimeType: 'audio/wav', buffer: wav });
  await page.getByText('Align bass MIDI').click();
  const input = page.getByLabel(/MIDI file ·/);
  const file = { name: 'phrase.mid', mimeType: 'audio/midi' };
  await input.setInputFiles({ ...file, buffer: Buffer.alloc(3) });
  await expect(page.getByText(/Truncated MIDI/)).toBeVisible();
  const events = [50, 144, 28, 90, 50, 28, 0, 50, 33, 90, 50, 33, 0, 50, 38, 90, 50, 38, 0];
  await input.setInputFiles({ ...file, buffer: Buffer.from([
    77, 84, 104, 100, 0, 0, 0, 6, 0, 0, 0, 1, 0, 100,
    77, 84, 114, 107, 0, 0, 0, events.length + 4, ...events, 0, 255, 47, 0,
  ]) });
  await page.getByLabel(/Pitched part/).selectOption('0');
  await page.getByLabel('Offset in seconds').fill('0.125');
  await page.getByLabel('Early recording time').fill('0.375');
  await page.getByLabel('Late recording time').fill('1.5');
  await expect(page.getByText(/Possible drift/)).toBeVisible();
  await page.getByLabel('Late recording time').fill('1.375');
  await expect(page.getByText(/Possible drift/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Listen · Middle' }).click();
  await expect(page.getByText('Auditioning note 2…')).toBeVisible();
  await expect(page.getByText('Auditioning note 2…')).toHaveCount(0, { timeout: 10000 });
  await expect(page.getByRole('alert')).toHaveCount(0);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save bass draft' }).click();
  const draft = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  expect(draft).toMatchObject({ reviewed: false, recording: 'reference.wav', track: 1, channel: 1 });
  expect(draft.notes[1]).toMatchObject({ pitch: 33, sourceTime: 0.75, time: 0.875, duration: 0.25 });
  await page.getByRole('button', { name: 'Reset timing' }).click();
  await expect(page.getByText('Note 2 at 0.750 s')).toBeVisible();
});
