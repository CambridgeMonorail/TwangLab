import { test as base, webkit, type Page } from '@playwright/test';

// Two seconds of silent 8 kHz mono PCM, generated in memory.
export const wav = Buffer.concat([
  Buffer.from('52494646247d000057415645666d74201000000001000100401f0000803e00000200100064617461007d0000', 'hex'),
  Buffer.alloc(32000),
]);

export const test = base.extend<{ libraryPage: Page }>({
  libraryPage: async ({ browserName, baseURL, page }, use) => {
    if (browserName !== 'webkit') {
      await use(page);
      return;
    }
    // Headless WebKit needs a disk-backed profile to store Blobs in IndexedDB.
    // An empty profile path creates a temporary profile isolated from user data.
    const context = await webkit.launchPersistentContext('', { baseURL });
    try {
      await use(context.pages()[0]);
    } finally {
      await context.close();
    }
  },
});
