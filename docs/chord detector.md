> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Local analysis](local-analysis.md)

# MP4 Chord‑Detection Extension for the Editor

## Purpose

**Library:** `chord_detector` — WebAssembly build of Adam Stark’s chord‑detection algorithm (NPM: `chord_detector`, GitHub: [https://github.com/myers/chord\_detector](https://github.com/myers/chord_detector)).

Add **automatic chord extraction** to the existing editor *only* when the user loads an MP4 **without** a companion chord‐JSON file.  The feature analyses the audio track in‑browser (Chrome), detects **major/minor chords**, and supplies a minimal JSON structure the editor already understands.

```json
[{ "name": "Bm", "time": 0.0 }, { "name": "Bm", "time": 2.0 }]
```

The extension is non‑destructive: if the user later imports their own JSON, that data supersedes the generated chords.

---

## Trigger Logic

1. **User opens an MP4** via the editor’s existing file picker.
2. **Editor search**: look for a sibling `.json` file (same basename) or a drag‑dropped JSON.
3. **No JSON found → run chord detection** (worker pipeline below).
4. **JSON found → skip detection** and load user‑provided data.

> **UX note:** show a toast “Generating chords – this may take a moment…” while the worker runs.

---

## High‑Level Pipeline

```text
UI Thread                 Web Worker                    chord_detector.wasm
──────────                ───────────                  ────────────────────
MP4 bytes ──► decodeAudioData ──►  mono PCM  ──►  detectChords()  ──►  labels
                                        ▲                               │
                   postMessage({pcm, sampleRate})            JSON stamps ◄── postMessage
```

* **Flow control** handled by promises / `onmessage`.
* PCM `ArrayBuffer` transferred, not copied, to keep UI responsive.

---

## UI Integration

| State                   | Action                                                                |
| ----------------------- | --------------------------------------------------------------------- |
| **Idle**                | Show *"Import MP4 or JSON"* button.                                   |
| **MP4 w/o JSON**        | Kick off worker, display spinner + progress bar if desired.           |
| **Worker done**         | Inject returned chords into existing timeline component, allow edits. |
| **User chooses “Save”** | Offer to download the freshly‑generated JSON (blob download).         |

If the user later imports their own JSON, replace the auto‑generated chords in the timeline state.

---

## Worker Details (\`chord‑worker.ts\`)

```ts
import { detectChords } from 'chord_detector';
self.onmessage = ({ data: { pcm, sampleRate } }) => {
  const mono = new Float32Array(pcm);
  const raw  = detectChords(mono, sampleRate); // library API
  const hop  = raw.hopSize / sampleRate;
  const stamps = raw.labels.map((lab,i)=>({name:lab,time:+(i*hop).toFixed(2)}));
  // squash repeats
  const out=[]; stamps.forEach((s,i)=>{if(!i||s.name!==stamps[i-1].name) out.push(s)});
  postMessage(out);
};
```

---

## Error Handling

* **Unsupported codec** – catch `decodeAudioData` rejection, prompt user to re‑encode audio.
* **Worker failure** – notify user *"Chord generation failed – you can still add chords manually."*

---

## Build & Nx Configuration (Chrome‑only)

* Worker compiled as an ES module (`type: 'module'`).
* WASM asset copied via `assets` in `project.json`.
* Update `tsconfig.app.json` to include `webworker` types.

---

## Future Hooks

* **Skip if cached** – store generated JSON in IndexedDB keyed by file hash.
* **Essentia fallback** – if richer chords needed, swap `detectChords` implementation without UI changes.
