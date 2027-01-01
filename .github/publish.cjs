// From the site root run node .github/publish.cjs (add --cards with Playwright
// and Chromium installed as in lesson-layout.yml to refresh the PNGs).
const fs = require("node:fs");
const base = "https://cambridgemonorail.github.io/TwangLab/";
const entries = [
  {
    slug: "library",
    title: "Free rhythm and lead guitar play-alongs",
    description:
      "Play along with a full band. Learn rhythm guitar, hear which notes fit each chord and practise solos at 75% and full speed with scrolling tab.",
    label: "Free guitar lessons",
    lines: ["Play rhythm.", "Take the lead."],
  },
  {
    slug: "start-here",
    song: "start-here",
    instrument: "guitar",
    visibility: "public",
    thumbnail: "obu9Q2pWNSA",
    summary: "Find a note you can end a lick on, even when the chord underneath you changes.",
    heading: "Start here",
    title: "Hear guitar chord changes | One Note, Two Chords",
    description:
      "Play D over Am7 and E7. Hear how the same note changes with the chord, find it on the fretboard and use it to end a guitar phrase.",
    label: "One Note, Two Chords",
    lines: ["Hear chord", "changes."],
  },
  {
    slug: "leave-four-open",
    song: "leave-four-open",
    instrument: "guitar",
    visibility: "public",
    thumbnail: "MjjSE-QgpR0",
    summary: "Turn a familiar scale into a blues solo that follows the band, even when you leave a beat empty.",
    title: "Solo over A minor blues | Leave Four Open",
    description:
      "Leave beat four open to hear the next chord coming. Practise an A minor blues solo with scrolling guitar tab at 75% speed, then play with the band.",
    label: "Leave Four Open",
    lines: ["Solo over", "A minor blues."],
  },
  {
    slug: "half-a-step-from-home",
    song: "half-a-step-from-home",
    instrument: "guitar",
    visibility: "public",
    thumbnail: "Did9u6vkCxE",
    summary: "Learn when to leave space for a singer and how to make a two-note reply sound like it belongs.",
    title: "Play guitar behind a singer | Half a Step From Home",
    description:
      "Hear the gap between vocal lines, answer the singer with a guitar lick and return to the rhythm part. Practise with the band at two speeds.",
    label: "Half a Step From Home",
    lines: ["Answer", "the singer."],
  },
];

const { choices, escape, names, publicVersions, shelf } = require("./instruments.cjs");
const versions = publicVersions(entries.slice(1));
const pages = [entries[0], ...versions];
const url = ({ slug }) =>
  base + (slug === "library" ? "" : `lessons/${slug}/index.html`);

function renderPage(page, versions, html) {
  const file = url(page).slice(base.length) || "index.html";
  const library = page.slug === "library";
  const slot = library
    ? /<!-- Instrument shelf -->[\s\S]*?<!-- End instrument shelf -->/
    : /<!-- Instrument -->[\s\S]*?<!-- End instrument -->/;
  if (!slot.test(html)) throw Error("Missing instrument markers in " + file);
  const content = library ? shelf(versions) : choices(page, versions);
  const markerName = library ? "instrument shelf" : "instrument";
  html = html.replace(slot, () =>
    `<!-- Instrument${library ? " shelf" : ""} -->\n        ${content}\n        <!-- End ${markerName} -->`
  );
  const part = library ? "" : names[page.instrument] + " · ";
  const title = escape(part + page.title + " | TwangLab");
  const description = escape(part + page.description);
  const image = base + "share/" + page.slug + ".png";
  const alt = escape(
    `TwangLab · ${page.label} — ${page.lines.join(" ")} Gold pick with a play symbol and a fretboard with gold and mint notes.`
  );
  const head = `    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${url(page)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="TwangLab" />
    <meta property="og:url" content="${url(page)}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${alt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${alt}" />`;
  const marker =
    /    <!-- Search and sharing -->[\s\S]*?    <!-- End search and sharing -->/;
  if (!marker.test(html)) throw Error("Missing metadata markers in " + file);
  return html.replace(marker, () =>
    "    <!-- Search and sharing -->\n" + head + "\n    <!-- End search and sharing -->"
  );
}

module.exports = { renderPage };

function publish() {
  const folders = fs.readdirSync("lessons", { withFileTypes: true });
  for (const folder of folders) {
    if (folder.isDirectory() && !versions.some((v) => v.slug === folder.name)) {
      throw Error("Remove non-public lesson folders from Pages before publishing");
    }
  }
  for (const version of versions) {
    const html = fs.readFileSync(url(version).slice(base.length), "utf8");
    const ids = [...html.matchAll(/data-id="([\w-]{11})"/g)].map((m) => m[1]);
    if (!ids.includes(version.thumbnail)) throw Error("Thumbnail outside lesson " + version.slug);
    version.count = ids.length;
  }
  for (const page of pages) {
    const file = url(page).slice(base.length) || "index.html";
    fs.writeFileSync(file, renderPage(page, versions, fs.readFileSync(file, "utf8")));
  }
  fs.writeFileSync(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((page) => "  <url><loc>" + url(page) + "</loc></url>").join("\n")}
</urlset>
`
  );
}

async function renderCards() {
  const browser = await require("@playwright/test").chromium.launch();
  try {
    const tab = await browser.newPage({
      viewport: { width: 1200, height: 630 },
    });
    const pick = fs.readFileSync("favicon.svg", "utf8");
    fs.mkdirSync("share", { recursive: true });
    for (const [index, page] of pages.entries()) {
      await tab.setContent(`<style>
        body { overflow: hidden; margin: 0; padding: 64px 70px; background: #0A1222; color: #fff; font-family: Arial, sans-serif; }
        header { display: flex; align-items: center; gap: 12px; font-size: 53px; font-weight: bold; letter-spacing: -2px; }
        header svg { width: 75px; height: 75px; margin-left: -7px; }
        p { margin: 80px 0 20px; color: #79E4D6; font-size: 34px; font-weight: bold; }
        h1 { margin: 0; font-size: 98px; line-height: 1.06; letter-spacing: -4px; }
        span { color: #FFCA42; }
        .neck { position: absolute; top: 0; right: -32px; overflow: visible; }
      </style>
      <header>${pick}TwangLab</header>
      <p>${escape(page.label)}</p>
      <h1>${escape(page.lines[0])}<br><span>${escape(page.lines[1])}</span></h1>
      <svg class="neck" width="480" height="630" viewBox="0 0 480 630">
        <g transform="rotate(18 260 315)">
          ${[-85, 95, 261, 414, 556, 687]
            .map(
              (y) =>
                `<path d="M93 ${y}H468" stroke="#31435b" stroke-width="6"/>`
            )
            .join("")}
          ${[0, 1, 2, 3, 4, 5]
            .map(
              (n) =>
                `<path d="M${
                  93 + n * 75
                } -120V800" stroke="#56708a" stroke-width="${7 - n}"/>`
            )
            .join("")}
          ${[8, 178, 338, 485, 622]
            .map(
              (y, n) =>
                `<circle cx="${
                  93 + 75 * ((n * 2 + index) % 5)
                }" cy="${y}" r="29" fill="${
                  n % 2 ? "#79E4D6" : "#FFCA42"
                }" stroke="#0A1222" stroke-width="8"/>`
            )
            .join("")}
        </g>
      </svg>`);
      // Reserve the right side for the fretboard, even for future lesson names.
      const fits = await tab.evaluate(() => {
        const range = document.createRange();
        for (const element of document.querySelectorAll("p, h1")) {
          range.selectNodeContents(element);
          const bounds = range.getBoundingClientRect();
          if (bounds.right > 770 || bounds.bottom > 570) return false;
        }
        return true;
      });
      if (!fits) throw Error("Shorten the card copy for " + page.slug);
      await tab.screenshot({ path: "share/" + page.slug + ".png" });
    }
  } finally {
    await browser.close();
  }
}
if (require.main === module) {
  publish();
  if (process.argv.includes("--cards")) renderCards();
}
