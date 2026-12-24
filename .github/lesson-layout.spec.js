const { test, expect, chromium, webkit } = require("@playwright/test");
const { readdirSync } = require("node:fs");
const { pathToFileURL } = require("node:url");

const lessons = readdirSync("lessons", { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

for (const engine of [chromium, webkit]) {
  test(engine.name() + " keeps lesson players inside the page", async () => {
    expect(lessons.length).toBeGreaterThan(0);
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ isMobile: true, hasTouch: true });
      // Keep the real iframe and its permissions without loading external media.
      await page.route("https://**", (route) => route.fulfill({ body: "" }));
      for (const lesson of lessons) {
        await page.goto(pathToFileURL(`lessons/${lesson}/index.html`).href);
        const player = page.locator("#screen iframe");
        await expect(player).toHaveAttribute("allowfullscreen", "");
        for (const width of [320, 360, 390, 844, 390]) {
          await page.setViewportSize({
            width,
            height: width === 844 ? 390 : 844,
          });
          const bounds = await player.evaluate((frame) => {
            const rect = frame.getBoundingClientRect();
            const column = frame.closest(".player").getBoundingClientRect();
            return {
              pageWidth: document.documentElement.scrollWidth,
              shortestLink: Math.min(
                ...Array.from(
                  document.querySelectorAll("nav a, footer a, #watch"),
                  (link) => link.getBoundingClientRect().height
                )
              ),
              left: rect.left - column.left,
              right: column.right - rect.right,
              height: rect.height,
            };
          });
          const label = `${lesson} at ${width}px`;
          expect.soft(bounds.pageWidth, label).toBe(width);
          expect.soft(Math.abs(bounds.left), label).toBeLessThan(1);
          expect.soft(Math.abs(bounds.right), label).toBeLessThan(1);
          expect.soft(bounds.height, label).toBeGreaterThanOrEqual(200);
          expect.soft(bounds.shortestLink, label).toBeGreaterThanOrEqual(44);
        }
      }
    } finally {
      await browser.close();
    }
  });
}
