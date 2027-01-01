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

test("Leave Four Open links rhythm practice to the slow solo", async ({
  page,
}) => {
  await page.route("https://**", (route) => route.fulfill({ body: "" }));
  await page.goto(pathToFileURL("lessons/leave-four-open/index.html").href);
  const tip = page.locator("#tip");
  await expect(tip).toContainText("strum down on one");
  await expect(page.locator(".queue [data-id]")).toHaveCount(5);
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 720 });
    await page.getByRole("link", { name: /Jump to the solo at 75%/ }).click();
    await expect(page.locator("#screen iframe")).toHaveAttribute(
      "src",
      /MjjSE-QgpR0\?playsinline=1&start=130$/
    );
    await expect(tip).toContainText("open A string");
    await expect(tip).toBeInViewport({ ratio: 1 });
    await page.getByRole("link", { name: /1\. Play the chords/ }).click();
    await expect(tip).toContainText("strum down on one");
    await expect(tip).toBeInViewport({ ratio: 1 });
  }
});

for (const engine of [chromium, webkit]) {
  test(
    engine.name() + " restores chapters and replays with a blocked embed",
    async () => {
      const browser = await engine.launch();
      try {
        const page = await browser.newPage({
          hasTouch: true,
          viewport: { width: 320, height: 760 },
        });
        await page.route("https://**", (route) => route.abort());
        const url = pathToFileURL("lessons/leave-four-open/index.html").href;
        const full = page.locator('.queue [href="#MjjSE-QgpR0"]');
        const cue = page.locator(".queue .cue");
        const current = page.locator('.queue [aria-current="true"]');
        const frame = page.locator("#screen iframe");
        const title = page.locator('#current[aria-live="polite"]');
        async function checkGuide() {
          await expect(current).toHaveAttribute("href", "#MjjSE-QgpR0-130");
          await expect(title).toHaveText("75% guide · starts at 2:10");
          await expect(frame).toHaveAttribute("src", /start=130$/);
          await expect(page.locator("#watch")).toHaveAttribute(
            "href",
            "https://www.youtube.com/watch?v=MjjSE-QgpR0&t=130s"
          );
        }
        await page.goto(url + "#MjjSE-QgpR0-130");
        await checkGuide();
        await expect(full).toContainText("10:21 total");
        await expect(cue).toContainText("Jump to 2:10");
        await full.tap();
        await expect(current).toHaveAttribute("href", "#MjjSE-QgpR0");
        await expect(frame).toHaveAttribute("src", /start=0$/);
        await expect(title).toContainText("Play the solo with TAB");
        await page.goBack();
        await checkGuide();
        for (const target of [
          cue,
          page.getByRole("button", { name: "Replay from 2:10" }),
          page.locator(".solo-jump"),
        ]) {
          const old = await frame.elementHandle();
          await target.tap();
          await expect(page.getByRole("status")).toContainText(
            "75% guide ready at 2:10"
          );
          expect(await old.evaluate((node) => node.isConnected)).toBe(false);
          await checkGuide();
        }
        await page.goForward();
        await expect(current).toHaveAttribute("href", "#MjjSE-QgpR0");
        await page.goto(url + "#MjjSE-QgpR0-9999");
        await expect(page.getByRole("status")).toContainText(
          "chapter is unavailable"
        );
        await expect(frame).toHaveAttribute(
          "src",
          /MjjSE-QgpR0\?playsinline=1&start=0$/
        );
        await cue.tap();
        await checkGuide();
        await expect(page.getByRole("status")).toBeEmpty();
      } finally {
        await browser.close();
      }
    }
  );
}

test("every chapter matches its displayed jump time", async ({ page }) => {
  await page.route("https://**", (route) => route.fulfill({ body: "" }));
  for (const lesson of lessons) {
    await page.goto(pathToFileURL(`lessons/${lesson}/index.html`).href);
    for (const link of await page.locator(".queue .cue").all()) {
      const time = (await link.locator("time").innerText()).replace(
        "Jump to ",
        ""
      );
      const [minutes, seconds] = time.split(":").map(Number);
      await link.click();
      await expect(link).toHaveAttribute("aria-current", "true");
      await expect(page.locator("#current")).toContainText("starts at " + time);
      await expect(page.locator("iframe")).toHaveAttribute(
        "src",
        new RegExp("start=" + (minutes * 60 + seconds) + "$")
      );
    }
  }
});

test("the fretboard still works without audio", async ({ page }) => {
  await page.addInitScript(() => {
    window.AudioContext = undefined;
  });
  await page.route("https://**", (route) => route.abort());
  await page.goto(pathToFileURL("index.html").href);
  await page.locator("#hear").click();
  await expect(page.locator("#sound-help")).toContainText("Select Am7 and E7");
  await page.locator("#e").click();
  await expect(page.locator("#caption")).toContainText("E7");
});

test("lesson pages are discoverable from the rendered home page", async ({ page }) => {
  await page.route("https://**", (route) => route.fulfill({ body: "" }));
  const home = pathToFileURL("index.html").href;
  await page.goto(home);
  const links = await page.locator("a[href]").evaluateAll((anchors) =>
    anchors.map((anchor) => anchor.href)
  );
  const pages = lessons.map((lesson) =>
    new URL(`lessons/${lesson}/index.html`, home).href
  );
  for (const url of pages) expect(links).toContain(url);
  for (const url of [home, ...pages]) {
    await page.goto(url);
    await expect(page).toHaveTitle(/\S/);
    await expect(page.locator("h1")).toBeVisible();
    const directives = await page
      .locator('meta[name="robots" i], meta[name="googlebot" i]')
      .evaluateAll((tags) => tags.map((tag) => tag.content).join(","));
    expect(directives, url).not.toMatch(/\b(noindex|none)\b/i);
  }
});

// Keep the original bookmarks independent of the current chapter list so
// removing a shared link cannot silently remove its regression coverage.
test("published chapters survive a redirect from the project path to a site root", async ({
  page,
}) => {
  const oldBase = "https://cambridgemonorail.github.io/TwangLab/";

  const bookmarks = {
    "start-here": ["obu9Q2pWNSA-40", "obu9Q2pWNSA-61", "obu9Q2pWNSA-87"],
    "half-a-step-from-home": [
      "hWiTpye-k0Y-89",
      "mNaE9L2lYLg-76",
      "Did9u6vkCxE-55",
      "Did9u6vkCxE-393",
    ],
    "leave-four-open": ["MjjSE-QgpR0-130"],
  };

  // Playwright only intercepts the first request in a redirect chain.
  // Serve the real HTML on loopback and intercept subsequent asset requests.
  const { createServer } = require("node:http");
  const { readFileSync } = require("node:fs");
  const pages = new Map(
    Object.keys(bookmarks).map((lesson) => {
      const file = `lessons/${lesson}/index.html`;
      return ["/" + file, readFileSync(file)];
    })
  );
  const server = createServer((req, res) => {
    const html = pages.get(req.url);
    res.writeHead(html ? 200 : 404, { "Content-Type": "text/html" });
    res.end(html);
  });
  await new Promise((resolve, reject) =>
    server.once("error", reject).listen(0, "127.0.0.1", resolve)
  );
  try {
    const newBase = `http://127.0.0.1:${server.address().port}/`;
    await page.route("**/*", (route) => {
      const url = route.request().url();
      if (url.startsWith(oldBase)) {
        return route.fulfill({
          status: 301,
          headers: { location: newBase + url.slice(oldBase.length) },
        });
      }
      if (url.startsWith(newBase)) {
        const file = new URL(url).pathname.slice(1);
        if (["library.js", "style.css"].includes(file))
          return route.fulfill({ path: file });
      }
      return route.fulfill({ body: "" });
    });

    for (const [lesson, cues] of Object.entries(bookmarks)) {
      for (const cue of cues) {
        const path = `lessons/${lesson}/index.html#${cue}`;
        await page.goto(oldBase + path);
        await expect(page).toHaveURL(newBase + path);
        await expect(
          page.locator('.queue [aria-current="true"]')
        ).toHaveAttribute("href", "#" + cue);
        await expect(page.locator("#watch")).toHaveAttribute(
          "href",
          `https://www.youtube.com/watch?v=${cue.slice(0, 11)}&t=${cue.slice(
            12
          )}s`
        );
      }
    }
  } finally {
    server.close();
  }
});

test("the library and nested lessons resolve the same gold pick icons", async ({ page }) => {
  const base = new URL("https://example.test/TwangLab/");
  const icons = [
    ["icon", "favicon.ico", 48],
    ["icon", "favicon-32x32.png", 32],
    ["icon", "favicon-192x192.png", 192],
    ["icon", "favicon.svg", 44],
    ["apple-touch-icon", "apple-touch-icon.png", 180],
  ];
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (!url.href.startsWith(base.href)) return route.fulfill({ body: "" });
    return route.fulfill({ path: url.pathname.slice(base.pathname.length) });
  });
  for (const path of ["index.html", ...lessons.map((slug) => `lessons/${slug}/index.html`)]) {
    await page.goto(new URL(path, base).href);
    for (const [rel, name, size] of icons) {
      const link = page.locator(`link[rel="${rel}"][href$="${name}"]`);
      await expect(link).toHaveJSProperty("href", new URL(name, base).href);
      const result = await link.evaluate(async ({ href }) => {
        const image = new Image();
        // Playwright skips requests ending in /favicon.ico during interception.
        image.src = href + "?decode";
        await image.decode();
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0);
        const pixel = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data);
        const w = image.naturalWidth;
        return [w, image.naturalHeight, pixel(w * 0.5, w * 0.2), pixel(w * 0.5, w * 0.43)];
      });
      expect(result, path + " " + name).toEqual([
        size, size, [255, 202, 66, 255], [10, 18, 34, 255],
      ]);
    }
  }
});

test("search, sharing and navigation agree with the sitemap without JavaScript", async ({
  browser,
}) => {
  const { readFileSync } = require("node:fs");
  const root = "https://cambridgemonorail.github.io/TwangLab/";
  const urls = [
    root,
    ...lessons.map((slug) => root + "lessons/" + slug + "/index.html"),
  ];
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (!url.startsWith(root)) return route.fulfill({ body: "" });
    return route.fulfill({
      path: url.slice(root.length).split("?")[0] || "index.html",
    });
  });
  const sitemap = readFileSync("sitemap.xml", "utf8");
  const listed = await page.evaluate((xml) => {
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    return Array.from(
      doc.querySelectorAll("urlset > url > loc"),
      (el) => el.textContent
    );
  }, sitemap);
  expect(listed.sort()).toEqual([...urls].sort());
  const cards = new Map();
  const titles = new Set(),
    summaries = new Set();
  for (const url of urls) {
    await page.goto(url);
    const meta = (key) =>
      page
        .locator(`meta[name="${key}"], meta[property="${key}"]`)
        .getAttribute("content", { timeout: 2000 });
    const title = await page.title();
    const summary = await meta("description");
    expect(title).toContain("TwangLab");
    expect(summary).toBeTruthy();
    titles.add(title);
    summaries.add(summary);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      url
    );
    expect(await meta("og:url")).toBe(url);
    expect(await meta("twitter:card")).toBe("summary_large_image");
    const image = await meta("og:image");
    const slug = url === root ? "library" : url.split("/").at(-2);
    expect(image).toBe(root + "share/" + slug + ".png");
    const alt = await meta("og:image:alt");
    expect(alt).toContain("TwangLab");
    if (url !== root) {
      const name = await page
        .locator(slug === "start-here" ? ".queue [data-id] span" : "h1")
        .first()
        .innerText();
      expect(title).toContain(name);
      expect(alt).toContain(name);
    }
    expect(await meta("og:image:type")).toBe("image/png");
    expect(await meta("og:image:width")).toBe("1200");
    expect(await meta("og:image:height")).toBe("630");
    const bytes = readFileSync(image.slice(root.length));
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([
      1200, 630,
    ]);
    for (const [other, card] of cards) {
      expect(bytes.equals(card.bytes), slug + " reuses " + other).toBe(false);
      expect(alt).not.toBe(card.alt);
    }
    cards.set(slug, { bytes, alt });

    // Check the published pixels too. Renaming a developer image would
    // otherwise satisfy URL and dimension checks alone.
    const palette = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const pixel = (x, y) => [...ctx.getImageData(x, y, 1, 1).data];
      const label = ctx.getImageData(70, 219, 700, 45).data;
      const mint = label.some(
        (v, i) =>
          i % 4 === 0 &&
          v === 121 &&
          label[i + 1] === 228 &&
          label[i + 2] === 214
      );
      return {
        background: pixel(0, 0),
        pick: pixel(100, 83),
        play: pixel(100, 96),
        mint,
      };
    }, image);
    expect(palette).toEqual({
      background: [10, 18, 34, 255],
      pick: [255, 202, 66, 255],
      play: [10, 18, 34, 255],
      mint: true,
    });
    for (const prefix of ["twitter", "og"]) {
      expect(await meta(prefix + ":title")).toBe(title);
      expect(await meta(prefix + ":description")).toBe(summary);
      expect(await meta(prefix + ":image")).toBe(image);
      expect(await meta(prefix + ":image:alt")).toBe(alt);
    }
    const internal = await page
      .locator("a[href]")
      .evaluateAll((links) => links.map((link) => link.href.split("#")[0]));
    for (const href of internal.filter((href) => href.startsWith(root)))
      expect(urls).toContain(href);
  }
  expect(titles.size).toBe(urls.length);
  expect(summaries.size).toBe(urls.length);
  await page.close();
});

test("broken links offer working recovery paths at any depth without JavaScript", async ({
  browser,
}) => {
  const root = "https://cambridgemonorail.github.io/TwangLab/";
  const repo = "https://github.com/CambridgeMonorail/TwangLab";
  const page = await browser.newPage({ javaScriptEnabled: false });
  const files = new Set([
    "style.css",
    "index.html",
    "favicon.svg",
    "apple-touch-icon.png",
    ...lessons.map((slug) => `lessons/${slug}/index.html`),
  ]);
  // Simulate Pages returning 404.html without changing the address bar.
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (!url.startsWith(root)) return route.abort();
    const file = url.slice(root.length).split("?")[0] || "index.html";
    if (files.has(file)) return route.fulfill({ path: file });
    return route.fulfill({ status: 404, path: "404.html" });
  });
  const project = page.getByRole("link", { name: /TwangLab on GitHub/ });
  for (const path of [
    "lessons/retired/index.html#old",
    "a/b/c/missing/",
    "assets/missing.png",
    "lessons/start-here/missing.css",
  ]) {
    const response = await page.goto(root + path);
    expect(response.status()).toBe(404);
    await expect(page).toHaveURL(root + path);
    await expect(
      page.getByRole("heading", { name: "Page not found" })
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex"
    );
    await expect(project).toHaveAttribute("href", repo);
    await expect(
      page.getByRole("link", { name: /Report a broken link/ })
    ).toHaveAttribute("href", repo + "/issues");
    const library = page.getByRole("link", {
      name: /Browse the lesson library/,
    });
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(10, 18, 34)"
    );
    await expect(library).toHaveJSProperty("href", root + "#lessons");
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBe(width);
    }
    await library.click();
    await expect(page).toHaveURL(root + "#lessons");
    await expect(page.locator("#lessons")).toBeVisible();
  }
  for (const path of [
    "",
    ...lessons.map((slug) => `lessons/${slug}/index.html`),
  ]) {
    await page.goto(root + path);
    await expect(project).toHaveAttribute("href", repo);
  }
  await page.close();
});

const library = pathToFileURL("index.html").href;
const lessonUrls = lessons.map((slug) => new URL(`lessons/${slug}/index.html`, library).href);
const pages = [library, ...lessonUrls];

test("library and lessons reflow with and without scripts, including 200% zoom", async ({ browser }) => {
  for (const javaScriptEnabled of [true, false]) {
    const page = await browser.newPage({ javaScriptEnabled });
    await page.route("https://**", (route) => route.abort());
    for (const url of pages) {
      await page.goto(url);
      // A 1280px desktop at 200% browser zoom has a 640 CSS pixel viewport.
      for (const width of [320, 360, 390, 844, 640, 1280]) {
        await page.setViewportSize({ width, height: width === 844 ? 390 : 800 });
        // Also magnify the document itself at desktop width to catch clipped controls.
        for (const zoom of width === 1280 ? [1, 2] : [1]) {
          await page.evaluate((scale) => { document.documentElement.style.zoom = scale; }, zoom);
          const overflow = await page.evaluate(() => {
            const outside = [...document.querySelectorAll("a, button, iframe, h1, img")]
              .filter((el) => {
                const box = el.getBoundingClientRect();
                return box.width && (box.left < -1 || box.right > innerWidth + 1);
              });
            return {
              extra: document.documentElement.scrollWidth - innerWidth,
              clipped: outside.map((el) => el.outerHTML.slice(0, 100)),
            };
          });
          expect(overflow, `${url} at ${width}px, zoom=${zoom}, JS=${javaScriptEnabled}`).toEqual({
            extra: 0, clipped: [],
          });
        }
      }
    }
    await page.close();
  }
});

test("keyboard users can reach and select every video and chapter", async ({ page }) => {
  await page.route("https://**", (route) => route.abort());
  for (const url of lessonUrls) {
    await page.goto(url);
    const links = await page.locator(".queue a").all();
    expect(links.length).toBeGreaterThan(0);
    // Start just before the queue, outside the third-party iframe.
    await page.locator("#watch").focus();
    for (const link of links) {
      await page.keyboard.press("Tab");
      await expect(link).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.locator('.queue [aria-current="true"]')).toHaveCount(1);
      await expect(link).toHaveAttribute("aria-current", "true");
      const hash = await link.getAttribute("href");
      const [, id, start] = hash.match(/^#([\w-]{11})(?:-(\d+))?$/);
      await expect(page.locator("#screen iframe")).toHaveAttribute(
        "src", `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&start=${start || 0}`
      );
      await expect(page.locator("#watch")).toHaveAttribute(
        "href", `https://www.youtube.com/watch?v=${id}${start ? "&t=" + start + "s" : ""}`
      );
    }
  }
});

test("source links, thumbnails and no-script destinations match the lesson catalogue", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.route("https://**", (route) => route.abort());
  const targets = new Map();
  const videos = new Map();
  const external = new Set([
    "https://github.com/CambridgeMonorail/TwangLab",
    "https://www.youtube.com/@TwangLab",
    "https://www.youtube.com/@TwangLab/videos",
  ]);
  const links = [];
  for (const url of pages) {
    await page.goto(url);
    const ids = await page.locator("[id]").evaluateAll((nodes) => nodes.map((node) => node.id));
    const fragments = new Set(ids);
    targets.set(url, fragments);
    links.push(...await page.locator("a").evaluateAll((nodes) => nodes.map((a) => a.href)));
    if (url === library) {
      await expect(page.locator("#lessons")).toBeVisible();
      await expect(page.locator("#hear")).toBeHidden();
      continue;
    }
    await expect(page.locator("#screen")).toBeHidden();
    const idsOnPage = new Set();
    videos.set(url, idsOnPage);
    for (const link of await page.locator(".queue a").all()) {
      await expect(link).toBeVisible();
      const href = await link.getAttribute("href");
      expect(href).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}(&t=\d+s)?$/);
      external.add(href);
      const params = new URL(href).searchParams;
      const id = params.get("v");
      const time = params.get("t");
      if (time) {
        expect(idsOnPage.has(id), href).toBe(true);
        const [m, s] = (await link.locator("time").innerText()).split(":").map(Number);
        expect(time).toBe((60 * m + s) + "s");
      } else {
        await expect(link).toHaveAttribute("data-id", id);
        idsOnPage.add(id);
      }
      const fragment = id + (time ? "-" + parseInt(time, 10) : "");
      expect(fragments.has(fragment), fragment).toBe(false);
      fragments.add(fragment);
    }
    expect(idsOnPage.size, url).toBeGreaterThan(0);
  }
  for (const href of links) {
    if (external.has(href)) continue;
    const dest = new URL(href);
    const hash = dest.hash.slice(1);
    dest.hash = "";
    if (dest.pathname.endsWith("/")) dest.pathname += "index.html";
    expect(targets.has(dest.href), href).toBe(true);
    if (hash) expect(targets.get(dest.href).has(hash), href).toBe(true);
  }
  await page.goto(library);
  const cards = await page.locator(".shelf a").all();
  expect(cards).toHaveLength(lessonUrls.length);
  for (const card of cards) {
    const href = await card.evaluate((a) => a.href);
    const ids = videos.get(href);
    expect(ids, href).toBeDefined();
    await expect(card.locator("small")).toHaveText(new RegExp("^" + ids.size + " videos?$"));
    await expect(card.locator("img")).toHaveCount(1);
    const src = await card.locator("img").getAttribute("src");
    expect([...ids].map((id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`)).toContain(src);
    videos.delete(href);
  }
  await page.close();
});

// Probe only fixed public hosts. Never navigate to URLs supplied by a PR or
// fetch video streams. Retry transient failures, then report the exact URL.
test("published videos and shelf thumbnails are available", async ({ page, request }) => {
  test.setTimeout(120000);
  await page.route("https://**", (route) => route.abort());
  const ids = new Set();
  for (const url of lessonUrls) {
    await page.goto(url);
    for (const id of await page.locator(".queue [data-id]").evaluateAll(
      (links) => links.map((link) => link.dataset.id)
    )) {
      expect(id).toMatch(/^[\w-]{11}$/);
      ids.add(id);
    }
  }
  expect(ids.size).toBeGreaterThan(0);
  for (const id of ids) {
    const video = encodeURIComponent("https://www.youtube.com/watch?v=" + id);
    const url = "https://www.youtube.com/oembed?url=" + video + "&format=json";
    await expect(async () => {
      const response = await request.get(url, { timeout: 5000, maxRedirects: 0 });
      expect(response.status(), url).toBe(200);
      expect(await response.json()).toMatchObject({ type: "video", title: expect.any(String) });
    }).toPass({ timeout: 15000, intervals: [1000, 3000] });
  }
  await page.goto(library);
  for (const img of await page.locator(".shelf img").all()) {
    const src = await img.getAttribute("src");
    expect(src).toMatch(/^https:\/\/i\.ytimg\.com\/vi\/[\w-]{11}\/hqdefault\.jpg$/);
    await expect(async () => {
      const response = await request.get(src, { timeout: 5000, maxRedirects: 0 });
      expect(response.status(), src).toBe(200);
      expect(response.headers()["content-type"]).toMatch(/^image\//);
      expect((await response.body()).length).toBeGreaterThan(0);
    }).toPass({ timeout: 15000, intervals: [1000, 3000] });
  }
});

// Render a text-only preview in memory. No pilot recording, chart, thumbnail
// or private video identifier belongs on Pages.
test("instrument discovery works by keyboard without scripts at both URL bases", async ({ browser }) => {
  const { publicVersions, shelf } = require("./instruments.cjs");
  const { renderPage } = require("./publish.cjs");
  const pilot = {
    song: "pilot", slug: "pilot", label: "You Don’t Need to Go Fast",
    instrument: "guitar", visibility: "public", thumbnail: "fixture0001",
    title: "You Don’t Need to Go Fast", lines: ["Count", "four"],
    count: 1, description: "Practise the groove.", summary: "Hold the groove.",
  };
  const bass = { ...pilot, slug: "pilot-bass", instrument: "bass" };
  const versions = publicVersions([
    pilot, bass, { ...pilot, song: "solo", slug: "solo", label: "Solo" },
    { ...bass, song: "solo", slug: "hidden", visibility: "unlisted" },
    { ...bass, song: "review", slug: "review", visibility: "held" },
  ]);
  expect(versions.map((v) => v.slug)).toEqual(["pilot", "pilot-bass", "solo"]);
  expect(() => publicVersions([pilot, pilot])).toThrow(/duplicate/);
  const template = `<!doctype html><head>
    <!-- Search and sharing -->
    <!-- End search and sharing -->
    <link rel="stylesheet" href="../../style.css"></head>
    <main><div class="song"><!-- Instrument --><!-- End instrument --></div></main>`;
  for (const prefix of ["/", "/TwangLab/"]) {
    const page = await browser.newPage({ javaScriptEnabled: false });
    const base = "https://preview.test" + prefix;
    await page.route("**/*", async (route) => {
      const url = route.request().url();
      if (url === base + "style.css") return route.fulfill({ path: "style.css" });
      if (url === base) return route.fulfill({ contentType: "text/html; charset=utf-8",
        body: `<link rel="stylesheet" href="style.css"><main>${shelf(versions)}</main>` });
      const version = versions.find((v) => url === base + "lessons/" + v.slug + "/index.html");
      if (!version) return route.abort();
      return route.fulfill({ contentType: "text/html; charset=utf-8", body: renderPage(version, versions, template) });
    });
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(base);
      const radio = (name) => page.getByRole("radio", { name });
      await radio("All").focus();
      await page.keyboard.press("ArrowRight");
      await expect(page.getByRole("link")).toHaveCount(2);
      await page.keyboard.press("ArrowRight");
      await expect(radio("Bass")).toBeChecked();
      await expect(page.getByRole("link")).toHaveCount(1);
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: /Bass.*You Don’t Need to Go Fast/i })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(base + "lessons/pilot-bass/index.html");
      await expect(page).toHaveTitle(/^Bass · You Don’t/);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /^Bass · /);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/pilot-bass\/index.html$/);
      const guitar = page.getByRole("link", { name: "Switch to Guitar" });
      await expect(guitar).toBeVisible();
      expect((await guitar.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await guitar.press("Enter");
      await expect(page).toHaveTitle(/^Guitar · /);
      await page.getByRole("link", { name: "Switch to Bass" }).click();
      await expect(page.locator('[aria-current="page"]')).toHaveText("Bass");
      await page.goto(base + "lessons/solo/index.html");
      await expect(page.getByRole("link")).toHaveCount(0);
      await expect(page.locator(".instrument")).toHaveText("Guitar");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await page.close();
  }
});
