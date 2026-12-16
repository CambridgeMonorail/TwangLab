import { test, expect } from '@playwright/test';

test('opens the TwangLab setup panel', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('TwangLab');
  await expect(page.getByRole('tablist', { name: 'TwangLab workspace' })).toBeVisible();

  await expect(page.getByRole('heading', { name: 'TwangLab', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Setup', selected: true })).toBeVisible();
  await expect(page.getByRole('tabpanel', { name: 'Setup' })).toBeVisible();

  await page.getByRole('tab', { name: 'Help' }).click();
  await expect(page.getByRole('heading', { name: 'Help', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'TwangLab', exact: true })).toHaveCount(0);

  await page.getByRole('tab', { name: 'Setup' }).click();
  await expect(page.getByRole('heading', { name: 'TwangLab', exact: true })).toBeVisible();
});

test('keeps setup and the selected recording available when a view cannot load', async ({ page }) => {
  await page.route(/\/ChordsPage(?:-[\w-]+\.js|\.tsx)(?:\?.*)?$/, route => route.abort());
  await page.goto('/');
  await page.getByLabel('Song File (Audio/Video)').setInputFiles({
    name: 'Selected.wav', mimeType: 'audio/wav', buffer: Buffer.alloc(0),
  });
  await page.getByRole('tab', { name: 'Chords' }).click();
  await expect(page.getByRole('alert')).toContainText('This view could not open');
  await page.getByRole('tab', { name: 'Setup' }).click();
  await expect(page.getByText('Selected.wav')).toBeVisible();
});
