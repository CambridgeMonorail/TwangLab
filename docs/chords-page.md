# 🎸 Chords Page Refactor & Metadata Upgrade

*Developer Implementation Guide*

---

## 0. Objective

Replace the current **“Debug”** view with a **user-facing “Chords”** page that:

1. Shows every unique chord detected in the video, in an easy-to-scan grid.
2. Lets users click a chord card to jump the player to its first appearance.
3. Optionally surfaces song metadata (`songName`, `bandName`, `key`, `bpm`, `genre`) when available.

---

## 1. Routing & Navigation

| Current              | New                                                          | Action                                      |
| -------------------- | ------------------------------------------------------------ | ------------------------------------------- |
| Tab label: **Debug** | **Chords**                                                   | Update navigation components & i18n.        |
| Route: `/debug`      | `/chords`                                                    | Rename in router config & any `routerLink`. |
| `<title>` element    | `{{ songName }} — Chords` *if present*<br>`Chords` otherwise | Set in `ChordsPage` component.              |

---

## 2. Data Layer

### 2.1 `chord-library.service.ts` (renamed)

```ts
export interface ChordInfo {
  name: string;          // e.g. "Bm"
  firstSeenSec: number;  // seconds
  occurrences: number;   // total times detected
  diagramSvg: SafeHtml;  // sanitised SVG
}

export interface SongMetadata {
  songName?: string;
  bandName?: string;
  key?: string;
  bpm?: number;
  genre?: string;
}

getUniqueChords(): ChordInfo[];
getTotalChanges(): number;
getMetadata(): SongMetadata | null;
```

> **Rename** files & symbols that used `chord-mapping` → `chord-library`.

### 2.2 Tests

* `chord-library.service.spec.ts` should verify the three getters.

---

## 3. Page Layout

```
<ChordsPage>
│
├── SongInfoBar      (optional; hides if metadata null)
├── ChordStatsBar
└── ChordGrid
     └── ChordCard   (one per unique chord)
```

### 3.1 SongInfoBar

*Rendered only when at least one metadata field exists.*

```html
<div class="rounded-md bg-muted p-2 text-sm text-gray-500 flex flex-wrap gap-x-2 items-center">
  🎵 <span *ngIf="meta.songName">{{ meta.songName }}</span>
  <span *ngIf="meta.bandName">• {{ meta.bandName }}</span>
  <span *ngIf="meta.key">Key: {{ meta.key }}</span>
  <span *ngIf="meta.bpm">• {{ meta.bpm }} BPM</span>
  <span *ngIf="meta.genre">• {{ meta.genre }}</span>
</div>
```

### 3.2 ChordStatsBar

| Card          | Text                    | Source                     |
| ------------- | ----------------------- | -------------------------- |
| Unique chords | **Chords Found**        | `getUniqueChords().length` |
| Total changes | **Total Chord Changes** | `getTotalChanges()`        |

> Hide all former debug-only cards (`Success Rate`, `SVGs Rendered`, etc.).

### 3.3 ChordGrid

* CSS grid: `grid-auto-fill, minmax(250px, 1fr)`; `gap: 1rem`.
* Each **ChordCard** structure:

| Section | Content                                      |
| ------- | -------------------------------------------- |
| Header  | `{{ chord.name }}` (xl, bold)                |
| Diagram | Embedded `diagramSvg` at **120 × 140 px**    |
| Stats   | “First at {{ mm\:ss }} • ×{{ occurrences }}” |

Click handler → `player.seek(chord.firstSeenSec)`.

**Expandable “Details” (optional):** collapsed panel showing raw fingering JSON; dev-oriented players can peek.

---

## 4. Text & i18n Keys

| Key                    | Default English                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------- |
| `chords.hero.noMeta`   | “All chords detected in your recording. Click a chord to jump to its first appearance.” |
| `chords.hero.withMeta` | “All chords detected in **{song}**. Click a chord to jump to its first appearance.”     |
| `songInfo.key`         | “Key”                                                                                   |
| `songInfo.bpm`         | “BPM”                                                                                   |
| `songInfo.genre`       | “Genre”                                                                                 |

---

## 5. Styling

* Match existing card style from Setup page: `rounded-xl shadow-sm bg-card`.
* Respect dark-mode classes.
* Use Tailwind utilities where possible.

---

## 6. Dev-Only Elements

* Banner “Debug Information – open DevTools” stays behind `*ngIf="environment.dev"`.
* Any extra logs remain only in dev builds.

---

## 7. QA Checklist

| Scenario              | Expected outcome                                                |
| --------------------- | --------------------------------------------------------------- |
| Full metadata present | Title & hero mention song, SongInfoBar shows all fields.        |
| Partial metadata      | Only available fields rendered.                                 |
| No metadata           | Fallback text; SongInfoBar hidden.                              |
| Click chord card      | Player seeks to correct timestamp.                              |
| Dev build             | Debug banner visible; raw JSON available under expandable pane. |
| Prod build            | No debug messages, clean UI.                                    |

---

## 8. Follow-up Tasks

1. Update documentation / README with the new route.
2. Regenerate storybook snapshots for `ChordCard` and `SongInfoBar`.
3. Review any external links or bookmarks that pointed to `/debug`.

---

Happy coding! 🎉
