// From the site root run node .github/publish.cjs (add --cards with Playwright
// and Chromium installed as in lesson-layout.yml to refresh the PNGs).
const fs = require("node:fs");
const base = "https://cambridgemonorail.github.io/TwangLab/";
const pages = [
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
    title: "Hear guitar chord changes | One Note, Two Chords",
    description:
      "Play D over Am7 and E7. Hear how the same note changes with the chord, find it on the fretboard and use it to end a guitar phrase.",
    label: "One Note, Two Chords",
    lines: ["Hear chord", "changes."],
  },
  {
    slug: "leave-four-open",
    title: "Solo over A minor blues | Leave Four Open",
    description:
      "Leave beat four open to hear the next chord coming. Practise an A minor blues solo with scrolling guitar tab at 75% speed, then play with the band.",
    label: "Leave Four Open",
    lines: ["Solo over", "A minor blues."],
  },
  {
    slug: "half-a-step-from-home",
    title: "Play guitar behind a singer | Half a Step From Home",
    description:
      "Hear the gap between vocal lines, answer the singer with a guitar lick and return to the rhythm part. Practise with the band at two speeds.",
    label: "Half a Step From Home",
    lines: ["Answer", "the singer."],
  },
];

const escape = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
const url = ({ slug }) =>
  base + (slug === "library" ? "" : `lessons/${slug}/index.html`);

function publish(page) {
  const file = url(page).slice(base.length) || "index.html";
  const html = fs.readFileSync(file, "utf8");
  const title = escape(page.title + " | TwangLab");
  const description = escape(page.description);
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
  fs.writeFileSync(
    file,
    html.replace(
      marker,
      () =>
        "    <!-- Search and sharing -->\n" +
        head +
        "\n    <!-- End search and sharing -->"
    )
  );
}

pages.forEach(publish);
fs.writeFileSync(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((page) => "  <url><loc>" + url(page) + "</loc></url>").join("\n")}
</urlset>
`
);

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
if (process.argv.includes("--cards")) renderCards();
