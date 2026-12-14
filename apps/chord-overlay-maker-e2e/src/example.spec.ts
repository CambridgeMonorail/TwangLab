import { test, expect } from '@playwright/test';

test('opens the TwangerWang setup panel', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'TwangerWang', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Setup', selected: true })).toBeVisible();
  await expect(page.getByRole('tabpanel', { name: 'Setup' })).toBeVisible();

  await page.getByRole('tab', { name: 'Help' }).click();
  await expect(page.getByRole('heading', { name: 'Help', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'TwangerWang', exact: true })).toHaveCount(0);

  await page.getByRole('tab', { name: 'Setup' }).click();
  await expect(page.getByRole('heading', { name: 'TwangerWang', exact: true })).toBeVisible();
});
