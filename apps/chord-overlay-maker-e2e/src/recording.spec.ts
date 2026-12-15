import { expect, test } from '@playwright/test';

const media = process.env['CHORD_TEST_MEDIA'];
const chart = process.env['CHORD_TEST_CHART'];

if (media && chart) {
  test.use({ hasTouch: true, trace: 'off', video: 'off', screenshot: 'off' });

  test('plays a local recording through phone, tablet and desktop resizing', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://localhost:4300/');
    expect(new URL(page.url()).origin).toBe('http://localhost:4300');
    await page.getByLabel('Song File (Audio/Video)').setInputFiles(media);
    await page.getByLabel('Chord Data (Optional)').setInputFiles(chart);
    await expect(page.getByRole('tab', { name: 'Editor' })).toBeEnabled();
    await page.getByRole('tab', { name: 'Playback' }).tap();
    const player = page.locator('audio, video');
    const seek = page.getByRole('slider', { name: 'Seek recording' });
    await expect(seek).toBeEnabled();
    await player.evaluate((element: HTMLMediaElement) => {
      element.muted = true;
      element.currentTime = 6;
    });
    const position = () => player.evaluate((element: HTMLMediaElement) => element.currentTime);
    await page.getByRole('button', { name: 'Play', exact: true }).tap();
    await expect.poll(position).toBeGreaterThan(6.25);
    await page.getByRole('button', { name: 'Pause', exact: true }).tap();
    const paused = await position();
    for (const [width, height] of [[390, 844], [844, 390], [1024, 768], [1280, 900]]) {
      await page.setViewportSize({ width, height });
      await expect(page.getByTestId('chord-overlay-canvas')).toBeVisible();
      await expect(seek).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      expect(await position()).toBeCloseTo(paused, 1);
    }
  });
}
