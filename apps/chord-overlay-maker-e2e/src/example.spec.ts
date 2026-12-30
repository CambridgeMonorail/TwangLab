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

test('uses local fonts and keeps the gold workspace legible on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const requests: string[] = [];
  page.on('request', request => {
    if (['font', 'stylesheet'].includes(request.resourceType())) requests.push(request.url());
  });
  await page.goto('/');
  const wordmark = page.getByRole('heading', { name: 'TwangLab', exact: true });
  await expect(wordmark).toHaveCSS('font-family', /Comfortaa/);
  await expect(wordmark).toHaveCSS('font-weight', '700');
  await expect(wordmark).toHaveCSS('color', 'rgb(255, 202, 66)');
  const current = page.getByRole('tab', { selected: true });
  await expect(current).toHaveCSS('background-color', 'rgb(255, 202, 66)');
  await expect(current).toHaveCSS('font-family', /Inter/);
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    // Firefox serialises quoted CSS family names with their quotes.
    return Array.from(document.fonts)
      .filter(face => face.status === 'loaded')
      .map(face => face.family.replace(/^["']|["']$/g, ''));
  });
  expect(loaded).toEqual(expect.arrayContaining(['Comfortaa', 'Inter']));
  expect(requests.every(url => new URL(url).origin === new URL(page.url()).origin)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await page.getByRole('tab').evaluateAll(tabs => tabs.every(tab => tab.scrollWidth <= tab.clientWidth))).toBe(true);
});
