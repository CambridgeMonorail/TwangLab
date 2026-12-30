import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { wav } from './library-fixture';

test('auditions a local bass part and saves source and recording times separately', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('song-file-input').setInputFiles({ name: 'reference.wav', mimeType: 'audio/wav', buffer: wav });
  await page.getByText('Align bass MIDI', { exact: true }).click();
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
  await expect(page.getByLabel('Position for note 1', { exact: true })).toHaveValue("4");
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save bass draft' }).click();
  const draft = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  expect(draft).toMatchObject({ reviewed: false, recording: 'reference.wav', track: 1, channel: 1 });
  expect(draft.notes[1]).toMatchObject({ pitch: 33, sourceTime: 0.75, time: 0.875, duration: 0.25 });
  await page.getByRole('button', { name: 'Reset timing' }).click();
  await expect(page.getByText('Note 2 at 0.750 s')).toBeVisible();
});

test('locks bass positions, reopens the chart and retains them at both speeds and in export', async ({ page }) => {
  test.setTimeout(60000);
  const fixture = JSON.parse(await readFile(resolve(__dirname, '../../../docs/fixtures/bass-crossing.json'), 'utf8'));
  const notes = fixture.study.notes.map(({ time, duration }: { time: number; duration: number }, i: number) =>
    ({ time, duration, pitch: [28, 35, 38, 40, 43, 38, 35][i] }));
  const audio = Buffer.concat([wav, Buffer.alloc(32000)]);
  audio.writeUInt32LE(audio.length - 8, 4);
  audio.writeUInt32LE(audio.length - 44, 40);
  await page.goto('/');
  await page.getByTestId('song-file-input').setInputFiles({ name: 'crossing.wav', mimeType: 'audio/wav', buffer: audio });
  await page.getByText('Open a saved bass draft').click();
  await page.getByLabel('Bass draft from Align bass MIDI').setInputFiles({
    name: 'crossing.bass-draft.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ kind: 'bass-midi-draft', notes })),
  });
  const save = page.getByRole('button', { name: 'Save bass chart' });
  await expect(save).toBeDisabled();
  await expect(page.getByLabel('Position for note 2')).toHaveValue('3');
  await page.getByLabel('Position for note 2').selectOption('4');
  await expect(page.getByLabel('Lock note 2')).toBeChecked();
  await page.getByLabel('Position for note 5').selectOption('2');
  await expect(page.getByLabel('Position for note 2')).toHaveValue('4');
  await page.getByLabel('Gold target 2').check();
  await page.getByLabel('I reviewed the positions').check();
  const pending = page.waitForEvent('download');
  await save.click();
  const chart = await readFile(await (await pending).path());
  const { study } = JSON.parse(chart.toString());
  expect(study.instrument).toBe('bass');
  expect(study.notes[1]).toEqual({ time: 0.5, duration: 0.4, string: 4, fret: 7, target: true });
  expect(study.notes[4]).toMatchObject({ string: 2, fret: 5, target: false });
  await page.getByTestId('chord-data-input').setInputFiles({
    name: 'reviewed.json', mimeType: 'application/json', buffer: chart,
  });
  await expect(page.getByText('1 chord loaded')).toBeVisible();
  await page.getByRole('tab', { name: 'Playback' }).click();
  await page.getByText('Play song study').click();
  await page.getByLabel('Mute guide tone').uncheck();
  const player = page.getByTestId('audio-player');
  for (const rate of [0.75, 1]) {
    await page.getByRole('combobox', { name: 'Speed' }).selectOption(String(rate));
    await expect(player).toHaveJSProperty('playbackRate', rate);
    await player.evaluate((el: HTMLAudioElement) => new Promise<void>(done => {
      el.addEventListener('seeked', () => done(), { once: true });
      el.currentTime = 0.5;
    }));
    await expect(page.getByTestId('navigator-tab')).toHaveAccessibleName(/Playing chord target on string 4, fret 7/);
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect.poll(() => player.evaluate((el: HTMLAudioElement) => el.currentTime), { timeout: 10000 }).toBeGreaterThan(1);
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
  }
  await page.getByText('Offline video export').click();
  const render = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save render chart' }).click();
  expect(JSON.parse(await readFile(await (await render).path(), 'utf8')).study).toEqual(study);
});
