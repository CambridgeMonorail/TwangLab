import { expect, test } from '@playwright/test';
import { wav } from './library-fixture';

test.use({ deviceScaleFactor: 2 });

// Drive the real canvas with repeatable presentation gaps, independent of CI load.
test('dense bass tab sheds pixels before warning', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('song-file-input').setInputFiles({ name: 'practice.wav', mimeType: 'audio/wav', buffer: wav });
  await page.getByTestId('chord-data-input').setInputFiles({
    name: 'study.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      chords: [{ time: 0, name: 'Em' }, { time: 1, name: 'Am' }],
      study: {
        instrument: 'bass', beats: [0, 0.5, 1, 1.5], sections: [{ time: 0, cue: 'Test' }],
        notes: Array.from({ length: 16 }, (_, index) => ({
          time: index / 8, string: 4, fret: index % 4, duration: 0.1, target: false,
        })),
      },
    })),
  });
  await expect(page.getByText('2 chords loaded')).toBeVisible();
  await page.getByRole('tab', { name: 'Playback' }).click();
  await page.getByText('Play song study').click();
  await page.getByLabel('Mute guide tone').check();
  await page.getByLabel('Tab timing').selectOption('60');
  const tab = page.getByTestId('navigator-tab');
  await expect(tab).toBeVisible();
  await expect.poll(() => tab.evaluate(node => (node as HTMLCanvasElement).width / node.clientWidth)).toBe(2);
  const reduced = await page.getByTestId('audio-player').evaluate(element => {
    const media = element as HTMLMediaElement;
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid=navigator-tab]');
    if (!canvas) throw Error('Missing study canvas');
    const frames: FrameRequestCallback[] = [];
    const original = window.requestAnimationFrame;
    window.requestAnimationFrame = cb => frames.push(cb);
    let time = 0;
    Object.defineProperties(media, {
      paused: { value: false, configurable: true },
      currentTime: { get: () => time, configurable: true },
    });
    try {
      media.dispatchEvent(new Event('playing'));
      let now = 0;
      const advance = (ms: number) => {
        now += ms;
        time = (time + ms / 1000) % 2;
        for (const frame of frames.splice(0)) frame(now);
      };
      for (let i = 0; i < 13; i++) advance(60);
      const reduced = canvas.width === canvas.clientWidth;
      for (let i = 0; i < 12; i++) advance(160);
      return reduced;
    } finally {
      window.requestAnimationFrame = original;
      Reflect.deleteProperty(media, 'paused');
      Reflect.deleteProperty(media, 'currentTime');
      media.dispatchEvent(new Event('pause'));
    }
  });
  expect(reduced).toBe(true);
  await expect(page.getByText(/Tab skipping/)).toBeVisible();
  await expect(page.getByLabel('Tab timing')).toHaveValue('60');
});
