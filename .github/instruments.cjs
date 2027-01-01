// Only approved public versions belong in the site tree. A shared song key
// pairs lessons without changing any existing slug or chapter fragment.
const names = { guitar: "Guitar", bass: "Bass" };
const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

function publicVersions(entries) {
  const versions = entries.filter((entry) => entry.visibility === "public");
  const keys = new Set();
  const slugs = new Set();
  for (const { song, slug, instrument } of versions) {
    const key = song + "/" + instrument;
    if (!song || !/^[a-z0-9-]+$/.test(slug) || !Object.hasOwn(names, instrument) ||
        keys.has(key) || slugs.has(slug)) {
      throw Error("Invalid or duplicate instrument version for " + slug);
    }
    keys.add(key);
    slugs.add(slug);
  }
  return versions;
}

function choices(page, versions) {
  const other = versions.find((v) => v.song === page.song && v.slug !== page.slug);
  const name = names[page.instrument];
  if (!other) return `<span class="instrument">${name}</span>`;
  return `<div class="versions" role="group" aria-label="Instrument for ${escape(page.label)}">
          <span class="instrument" aria-current="page">${name}</span>
          <a href="../${other.slug}/index.html">Switch to ${names[other.instrument]}</a>
        </div>`;
}

function shelf(versions) {
  const filters = new Set(versions.map((v) => v.instrument)).size > 1
    ? `<fieldset class="instruments">
          <legend>Show lessons for</legend>
          <label><input type="radio" name="part" value="all" checked /> All</label>
          <label><input type="radio" name="part" value="guitar" /> Guitar</label>
          <label><input type="radio" name="part" value="bass" /> Bass</label>
        </fieldset>
        ` : "";
  const cards = versions.map((v) => {
    if (!/^[\w-]{11}$/.test(v.thumbnail) || !v.count) throw Error("Check videos for " + v.slug);
    return `<a href="lessons/${v.slug}/index.html" data-part="${v.instrument}">
            <img src="https://i.ytimg.com/vi/${v.thumbnail}/hqdefault.jpg" alt="" loading="lazy" />
            <span class="instrument">${names[v.instrument]}</span>
            <small>${v.count} video${v.count === 1 ? "" : "s"}</small>
            <h3>${escape(v.heading || v.label)} →</h3>
            <p>${escape(v.summary)}</p>
          </a>`;
  });
  return `${filters}<div class="ways shelf">
          ${cards.join("\n          ")}
        </div>`;
}

module.exports = { choices, escape, names, publicVersions, shelf };
