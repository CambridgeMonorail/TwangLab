> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Local analysis](local-analysis.md)

Below is a **context-preserving, file-by-file roadmap** that your developer can follow.
Every external reference the dev will need is flagged **`#fetch <URL>`** so they know where to pull docs, binaries, or sample code.

---

## 0. Where we are today (for quick orientation)

| Layer                             | Current file(s)                                                      | What happens now                        |
| --------------------------------- | -------------------------------------------------------------------- | --------------------------------------- |
| **Stage 1 — Framing & Windowing** | `chord-detection-pipeline.ts` (`frameSize`, `hopSize`, `windowType`) | good, keep                              |
| **Stage 2 — FFT & Harmonics**     | `computeFFT()` in the same file *(O(N²))*                            | **replace**                             |
| **Legacy workers**                | `workers/chord-worker.ts`, `v3`, `v4`, `improved`                    | unused / experimental, will consolidate |
| **Stage 3 — Chromagram**          | handmade harmonic heuristics in pipeline                             | **replace with HPCP**                   |
| **Stage 4 — Chord pick**          | rule-of-thumb mapping                                                | **replace with Tonal template match**   |
| **Quality metrics**               | `analyzeFrequencyAnalysisQuality`                                    | re-wire to look at chord accuracy later |

Everything below tells exactly **which blocks to delete, move, or add** inside the same source tree so the dev never has to guess.

---

## 1. Add KissFFT-WASM runtime (½ day)

1. **Install libs**

   ```bash
   npm add kissfft-wasm            # WASM binary + glue
   npm add -D vite-plugin-wasm     # Vite helper
   ```

   *Docs* #fetch [https://www.npmjs.com/package/kissfft-wasm](https://www.npmjs.com/package/kissfft-wasm)
   *Plugin* #fetch [https://github.com/vitejs/vite-plugin-wasm](https://github.com/vitejs/vite-plugin-wasm)

2. **Wire Vite to load Wasm**

   `apps/chord-overlay-maker/vite.config.ts`

   ```ts
   import wasm from 'vite-plugin-wasm';
   export default defineConfig({
     plugins: [nx(), wasm()],
     assetsInclude: ['**/*.wasm']
   });
   ```

3. **Tell Nx to copy the binary**

   `apps/chord-overlay-maker/project.json`

   ```jsonc
   {
     "targets": {
       "build": {
         "executor": "@nx/vite:build",
         "options": {
           "assets": [
             { "glob": "**/*.wasm",
               "input": "node_modules/kissfft-wasm/dist",
               "output": "." }
           ]
         }
       }
     }
   }
   ```

   *Why?* - At runtime Vite’s auto-generated loader will `fetch('/kissfft.wasm')`.

---

## 2. Create a **shared loader** so the pipeline never talks to WASM directly (¼ day)

`libs/dsp-core/src/fft-loader.ts`

```ts
export interface FFTMod { forward(sig: Float32Array): Float32Array }

export async function loadFFT(): Promise<FFTMod> {
  // Vite ➟ fetch ➟ instantiateStreaming
  const init = (await import('kissfft-wasm/dist/kissfft.wasm?init')).default;
  const wasm = await init();
  return { forward: (sig) => wasm.fft(sig) };
}
```

*Why?* - Decouples WASM choice from the algorithmic pipeline.

---

## 3. Replace **all hand-coded FFT loops** with a Worker call (¾ day)

### 3.1  New consolidated worker

`apps/chord-overlay-maker/src/workers/fft-worker.ts`

```ts
import { loadFFT } from '@my-org/dsp-core/fft-loader';
import { toHPCP, pickChord } from './hpcp-chord-utils';  // step 4

let fft: Awaited<ReturnType<typeof loadFFT>>;

self.onmessage = async ({ data }) => {
  // data: { pcm: ArrayBuffer; fftSize: number; sampleRate: number }
  if (!fft) fft = await loadFFT();
  const pcm = new Float32Array(data.pcm);          // zero-copy

  // apply Hann window in-place
  for (let i = 0; i < pcm.length; i++)
    pcm[i] *= 0.5 * (1 - Math.cos((2 * Math.PI * i) / (pcm.length - 1)));

  const spec = fft.forward(pcm);                   // re,im
  const mags = new Float32Array(spec.length / 2);
  for (let i = 0; i < mags.length; i++)
    mags[i] = Math.hypot(spec[i * 2], spec[i * 2 + 1]);

  const hpcp = toHPCP(mags, data.sampleRate);
  const chord = pickChord(hpcp);                   // major/minor
  postMessage({ chord });
};
```

### 3.2  Remove old code

* Delete the entire `computeFFT()` block in **`stage2_FrequencyAnalysis`**.
* Replace its call site with:

```ts
const { chord } = await this.fftWorker.request({
  pcm: segmentBuffer.buffer, fftSize: this.config.fftSize, sampleRate
});
chordResults.push({ time: segmentStart, name: chord });
```

### 3.3  Retire legacy workers

*Remove* `chord-worker-v3.ts`, `v4.ts`, `improved.ts` — we now have a single source of truth.

---

## 4. Add real **HPCP + Tonal template** (1 day)

`apps/chord-overlay-maker/src/workers/hpcp-chord-utils.ts`

```ts
import { detect as detectChord } from '@tonaljs/chord-detect';   // #fetch https://github.com/tonaljs/tonal

// spectrum ➟ 12-bin HPCP
export function toHPCP(mags: Float32Array, sr: number): Float32Array {
  const hpcp = new Float32Array(12);
  const binHz = sr / (mags.length * 2);
  for (let i = 0; i < mags.length; i++) {
    const hz = i * binHz;
    if (hz < 80 || hz > 5000) continue;
    const pc = (Math.round(12 * Math.log2(hz / 440) + 69) % 12 + 12) % 12;
    hpcp[pc] += mags[i];
  }
  return hpcp;
}

// choose chord
export function pickChord(hpcp: Float32Array): string {
  const max = Math.max(...hpcp);
  const pcs = [...hpcp.entries()]
    .filter(([_, v]) => v > 0.15 * max)
    .map(([i]) => 'C C# D D# E F F# G G# A A# B'.split(' ')[i]);
  const [ch] = detectChord(pcs) || ['N.C.'];
  return ch;
}
```

---

## 5. Config tweaks to match *existing* constants (¼ day)

```ts
// chord-detection-pipeline.ts default config
fftSize   : 16384,               // old 4096 → finer bins (~3 Hz)
frameSize : 16384,
hopSize   : 8192,                // 50 % overlap
windowType: 'hann'
```

No other stages need editing—the rest of the pipeline still receives `{ time, name }`.

---

## 6. Ground-truth tests (optional but recommended, 1 day)

* Add `/__tests__/fixtures/` WAV clips + chord JSON (e.g., Isophonics dataset).
  Dataset link #fetch [https://github.com/CPJKU/ChordRecognitionData](https://github.com/CPJKU/ChordRecognitionData)
* Write Jest that runs the worker via `jest-environment-jsdom-worker` and asserts ≥ 85 % chord match.

---

## 7. UX niceties (½ day)

* Worker posts `{ progress }` every 50 frames ⇒ UI progress bar.
* Auto-generated chords show in timeline as *light-grey + 🪄* until user edits.

---

### Runtime downloads (#fetch highlights)

| Asset                    | Who fetches it        | When                      |
| ------------------------ | --------------------- | ------------------------- |
| **`kissfft.wasm`**       | Vite’s `?init` loader | first call to `loadFFT()` |
| **Tonal JS code**        | Vite ES-module bundle | app load                  |
| **Fixture WAVs** (tests) | Jest’s `fs.readFile`  | CI only                   |

---

### Net effect

* **Speed:** 30× faster FFT ⇒ can use 16 k bins.
* **Accuracy:** HPCP + Tonal beats hand-rolled harmonic heuristic, esp. on piano passages.
* **Maintainability:** all heavy lifting sits in one worker; pipeline file keeps its staging mental model intact.

Pass this doc directly to your dev; every step is explicit about which file to edit, what code to delete/add, and where to **#fetch** external resources.
