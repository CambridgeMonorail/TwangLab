import { readFile } from 'node:fs/promises';
import { expect, type Page } from '@playwright/test';
import { test, wav } from './library-fixture';

function controls(page: Page) {
  const tab = (name: string) => page.getByRole('tab', { name, exact: true }).click();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const chord = page.getByLabel('Chord 1 name', { exact: true });
  const media = (name: string) => page.getByTestId('song-file-input').setInputFiles({
    name, mimeType: 'audio/wav', buffer: wav,
  });
  const chart = (name: string) => page.getByTestId('chord-data-input').setInputFiles({
    name: 'chart.json', mimeType: 'application/json',
    buffer: Buffer.from(name ? JSON.stringify([{ name, time: 0 }]) : '{'),
  });
  return { tab, button, chord, media, chart };
}

test.beforeEach(async ({ libraryPage: page }) => {
  const { media, chart, tab, chord } = controls(page);
  await page.goto('/');
  await media('original.wav');
  await chart('Am');
  await expect(page.getByText('1 chord loaded')).toBeVisible();
  await tab('Editor');
  await expect(chord).toHaveValue('Am');
});

test('protects a draft across invalid input, media replacement and chart import', async ({ libraryPage: page }) => {
  const { chord, tab, chart, media, button } = controls(page);
  await chord.selectText();
  await chord.pressSequentially('E7');
  await expect(chord).toHaveValue('E7');
  await tab('Setup');
  await chart('');
  await expect(page.getByText(/Could not import the chord chart/)).toBeVisible();
  await media('other.wav');
  await button('Cancel').click({ timeout: 5000 });
  await expect(page.getByText('original.wav', { exact: true })).toBeVisible();
  await tab('Editor');
  await expect(chord).toHaveValue('E7');
  await expect.poll(() => page.locator('audio').evaluate((a: HTMLAudioElement) => a.duration)).toBe(2);
  await tab('Setup');
  await chart('Dm');
  const downloaded = page.waitForEvent('download');
  await button('Export JSON').click();
  const data = JSON.parse(await readFile(await (await downloaded).path(), 'utf8'));
  expect(data.chords[0].name).toBe('E7');
  await button('Discard changes').click();
  await tab('Editor');
  await expect(chord).toHaveValue('Dm');
});

test('reopening the same song requires explicit discard and reads the last commit', async ({ libraryPage: page }) => {
  const { chord, tab, button } = controls(page);
  await chord.selectText();
  await chord.pressSequentially('C');
  await expect(chord).toHaveValue('C');
  await button('Save Changes').click();
  await expect(page.getByText('Saved to Song library.', { exact: true })).toBeVisible();
  await chord.selectText();
  await chord.pressSequentially('G');
  await expect(chord).toHaveValue('G');
  await tab('Setup');
  await button('Open original.wav').click();
  await button('Cancel').click({ timeout: 5000 });
  await tab('Editor');
  await expect(chord).toHaveValue('G');
  await tab('Setup');
  await button('Open original.wav').click();
  await button('Discard changes').click();
  await expect(chord).toHaveValue('C');
});
