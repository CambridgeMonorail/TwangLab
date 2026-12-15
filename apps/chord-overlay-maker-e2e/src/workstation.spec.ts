import { expect, test } from '@playwright/test';

// Generate a mono PCM C–F–G–C progression. The live check sends only synthetic audio.
function progression() {
  const rate = 16000;
  const roots = [261.63, 349.23, 392, 261.63];
  const samples = rate * 3 * roots.length;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    const phase = 2 * Math.PI * roots[Math.floor(i / (rate * 3))] * (i % (rate * 3)) / rate;
    const triad = Math.sin(phase) + Math.sin(phase * 1.26) + Math.sin(phase * 1.5);
    wav.writeInt16LE(Math.trunc(7000 * triad), 44 + i * 2);
  }
  return wav;
}

if (process.env['CHORD_TEST_WORKSTATION'] === '1') {
  test('recovers from invalid audio and keeps a correction through reanalysis and reload', async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto('http://localhost:4300/');
    const input = page.getByLabel('Song File (Audio/Video)');
    const analyse = page.getByRole('button', { name: 'Analyse chords' });
    await input.setInputFiles({ name: 'Invalid.wav', mimeType: 'audio/wav', buffer: Buffer.from('invalid') });
    await analyse.click();
    await expect(page.getByText(/Chord recognition failed/)).toBeVisible({ timeout: 60000 });

    await input.setInputFiles({ name: 'Progression.wav', mimeType: 'audio/wav', buffer: progression() });
    await analyse.click();
    const chord = page.getByLabel('Chord 1 name', { exact: true });
    await expect(chord).toBeVisible({ timeout: 80000 });
    const finalChord = page.getByRole('combobox', { name: /^Chord [0-9]+ name$/ }).last();
    await expect(finalChord).toHaveValue('C');
    const correction = (await chord.inputValue()) === 'Dm7' ? 'E7' : 'Dm7';
    await chord.fill(correction);
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('Saved to Song library.', { exact: true })).toBeVisible();
    await page.getByRole('tab', { name: 'Setup' }).click();
    await page.getByRole('button', { name: 'Analyse again' }).click();
    await expect(chord).toHaveValue(correction, { timeout: 80000 });
    await expect(finalChord).toHaveValue('C');
    await page.reload();
    await page.getByRole('button', { name: /Open Progression/ }).click();
    await expect(chord).toHaveValue(correction);
    await page.getByRole('tab', { name: 'Playback' }).click();
    const audio = page.getByTestId('audio-player');
    await audio.evaluate((el: HTMLMediaElement) => { el.muted = true; });
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect.poll(() => audio.evaluate((el: HTMLMediaElement) => el.currentTime)).toBeGreaterThan(0.5);
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
  });
}
