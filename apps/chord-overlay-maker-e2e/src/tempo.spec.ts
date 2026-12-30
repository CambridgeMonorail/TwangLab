import { expect } from '@playwright/test';
import { test, wav } from './library-fixture';

test('types BPM one digit at a time and reopens the exact saved tempo', async ({ libraryPage: page }) => {
  await page.goto('/');
  await page.getByTestId('song-file-input').setInputFiles({
    name: 'tempo.wav', mimeType: 'audio/wav', buffer: wav,
  });
  await page.getByTestId('chord-data-input').setInputFiles({
    name: 'chart.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([{ name: 'Am', time: 0 }])),
  });
  await expect(page.getByText('1 chord loaded')).toBeVisible();
  await page.getByRole('tab', { name: 'Editor' }).click();
  const tempo = page.getByLabel('BPM (Beats Per Minute)');
  await tempo.pressSequentially('120');
  await expect(tempo).toHaveValue('120');
  await tempo.pressSequentially('.75');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText('Saved to Song library.', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Open tempo.wav' }).click();
  await expect(tempo).toHaveValue('120.75');
});
