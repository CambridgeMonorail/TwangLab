# Adding Chord Diagrams with SVGuitar

A comprehensive guide for integrating SVGuitar chord diagrams into the scrolling chord overlay video player.

## Overview

Add on-the-fly chord diagrams above the scrolling chord names in your video player, using the open-source **[SVGuitar](https://github.com/omnibrain/svguitar)** renderer.

## Technology Stack

| Component        | Requirements                                           |
| ---------------- | ------------------------------------------------------ |
| Frontend         | TypeScript / ES6+ (plain JS works too)                |
| Diagram Library  | `svguitar` ≥ 3.4.0                                    |
| Optional Helpers | See mapping strategies below                           |
| Target Guitar    | Standard tuning (E A D G B E)                         |
| Input Data       | Timeline emits chord symbols like `D`, `Bm`, `G7`    |

## SVGuitar API Basics

### Minimum Example

```ts
import { SVGuitarChord } from "svguitar";

new SVGuitarChord("#target")
  .chord({
    fingers: [ [2,2,"2"], [3,3,"4"], [4,3,"3"], [6,"x"] ],
    barres:  [{ fromString:5, toString:1, fret:1, text:"1" }],
    title:   "F#m",
    position: 1          // lowest displayed fret (omit ⇒ nut)
  })
  .draw();
```

### Required Fields

- `fingers`: `[string#, fret#, label|options]` — use `'x'` for muted strings, `0` for open.
- `barres`: optional, same string numbering (6 = low‑E, 1 = high‑E).

Everything else (orientation, colors, fonts, style:'handdrawn', etc.) is cosmetic.

## Mapping Chord Symbol → Fingering Data

Choose **one** of these mutually exclusive strategies.

### Option A: Compute at Runtime

```bash
npm i chord-fingering @tonaljs/chord
```

```ts
import { findGuitarChord } from "chord-fingering";

export function fingeringFromSymbol(symbol:string){
  const { fingerings } = findGuitarChord(symbol);
  const shape           = fingerings[0];           // easiest voicing

  const fingers = shape.positions.map(p =>
    p.fret === 0 ? [p.stringIndex+1, 0] : [p.stringIndex+1, p.fret, `${p.fret}`]);

  const barres  = shape.barre ? [{
      fromString: Math.min(...shape.barre.stringIndices)+1,
      toString:   Math.max(...shape.barre.stringIndices)+1,
      fret:       shape.barre.fret,
      text:       `${shape.barre.fret}`
  }] : [];

  return { fingers, barres, position: Math.min(...fingers.filter(f=>f[1]>0).map(f=>f[1])) };
}
```

**Pros:** Small code, works for exotic chords.  
**Cons:** ~35 kB bundle, tiny CPU cost per new symbol.

### Option B: Lookup in JSON Dictionary (Zero Math)

- Grab a ready‑made file (≈1 MB‑13 MB depending on how many voicings).
- Structure example:

```json
{
  "C#m": [{
    "positions": ["x","4","6","6","5","4"],
    "fingerings": [["0","1","3","4","2","1"]]
  }]
}
```

Convert each character of `positions`:
`"x"→[string,"x"], "0"→open, "1".."9"→fretted`.

**Pros:** Instant; no extra deps.  
**Cons:** Large file; limited to bundled shapes.

### Option C: Custom Parser + Rule-Based Voicing

Use **`chord-symbol`** to parse the text, then **`@tonaljs/chord`** or your own logic to generate fingerings (good for alt‑tunings or left‑hand diagrams).

## Integration Flow

1. **Timeline tick** → receive `symbol` (e.g. `"Bm"`).
2. **Normalize** (capitalise root, strip whitespace).
3. **Fetch fingering** via chosen strategy **with in‑memory cache**:

   ```ts
   const data = cache.get(symbol) ?? cache.set(symbol, fingeringFromSymbol(symbol));
   ```

4. **Render**:

   ```ts
   new SVGuitarChord(container)
     .configure({ position: data.position })
     .chord({ ...data, title:symbol })
     .draw();
   ```

5. **Reuse SVGs** whenever the same symbol repeats.
6. **(Optional)** perform heavy lookups in a Web Worker to avoid jank.

## Performance & UX Tips

- **Cache** rendered SVG strings keyed by symbol.
- **Pre‑render** uncommon chords during loading screens.
- **Responsive sizing**: wrap the SVG in `max-width:100%` and let flex/grid handle layout.
- **Hand‑drawn mode** for a lo‑fi aesthetic: `style:'handdrawn'`.
- **User‑selectable voicings**: expose the alternative `fingerings[]` list returned by Option A.

## Deliverables Checklist

- [ ] Decide mapping strategy and add required deps / data file.
- [ ] Utility `getChordDiagram(symbol:string): {svg:string|HTMLElement}`.
- [ ] Integrate utility into the scrolling‑chord renderer.
- [ ] Local cache (Map) with eviction policy or LRU ≥ 200 entries.
- [ ] Visual QA across desktop & mobile breakpoints (positioning, scale, text legibility).
- [ ] Optional polish: hand‑drawn style toggle; voicing‑cycle UI; worker pre‑compute.

> **Ready to ship once every box above is ticked.**
