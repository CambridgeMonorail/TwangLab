Below is a **designer-ready style brief** that tells the dev **what** to change in order to “wang” the UI and nod to those gloriously OTT *Numberwang* vibes—without drowning TwangerWang in neon soup.
(Use your preferred tooling; class names / tokens are suggestions only.)

---

## 1. Colour refresh – add controlled neon pops

| Token                      | Old value                             | **New value**               | Where to apply                                        |
| -------------------------- | ------------------------------------- | --------------------------- | ----------------------------------------------------- |
| `--color-accent-primary`   | n/a                                   | **#D015FF** (Neon Magenta)  | Primary buttons, active tabs, sliders, progress bars  |
| `--color-accent-secondary` | n/a                                   | **#16E865** (Electric Lime) | Success toasts, hover states, accent icons            |
| `--color-bg-dark`          | n/a                                   | **#0B0B10** (Near-black)    | Optional dark header/footer sections, modal backdrops |
| Keep                       | Parchment texture (`--color-bg-base`) |                             | Maintains current warmth & legibility                 |

*Pro tip:* Magenta + parchment meets WCAG AA at ≥24 px; use black text or add a subtle drop-shadow on smaller neon labels.

---

## 2. Typography – bring on the bubble font

| Hierarchy                     | **Google Font**      | Fallback          | Usage                                   |
| ----------------------------- | -------------------- | ----------------- | --------------------------------------- |
| Display / H1-H3               | **Baloo 2** 700      | system-ui rounded | Logo, main headings (“Pick Your Tune…”) |
| Body / UI                     | Inter 400-600 (keep) | sans-serif        | Paragraphs, helper copy                 |
| Numeral flourishes (optional) | Rubik Bubbles 400    | Baloo 2           | Watermark numbers, big digits in hero   |

Add fonts via `@import` or `<link rel="preconnect" href="https://fonts.googleapis.com">`.

---

## 3. Background flair – subtle, not circus

* **Faint number swirl:**

  * SVG pattern of over-sized digits at 3 % opacity, centred behind the upload panel.
  * Key-frame: `rotateZ 0→360deg` over 20 s linear infinite.

* **Stage-lights sparkle (optional):**

  * Tiny radial-gradient dots on dark sections (`--color-bg-dark`) to echo *Numberwang* star-cloth.

---

## 4. Component styling

### Upload cards

1. Replace dashed brown border with a **2 px neon magenta outline** (`--color-accent-primary`).
2. On hover: apply **glow** (`box-shadow: 0 0 6px var(--color-accent-primary)`).
3. After both files are present, trigger a **Y-axis flip** (0.6 s `ease-in-out`) that reveals the “Jam!” controls—mirrors the “Rotate the board!” gag.

### Buttons & CTAs

* **Fill:** magenta background, off-black text (`#141414`).
* **Hover:** switch to lime fill, scale 1.05, subtle glow.
* Rename primary CTA to **“Load & Wang!”** if copy change approved.

### Toasts

* Success → lime badge + text “That’s TwangerWang!”
* Error → magenta outline, message “Wang-dang-it! Something went wrong.”

---

## 5. Iconography

Swap any thin-line icons for **rounded, 2 px stroke** versions (e.g. Phosphor “MusicNoteSimple”, “UploadSimple”) to harmonise with Baloo’s chunky curves.

---

## 6. Motion guidelines

* Keep all new animations under **800 ms** and respect `prefers-reduced-motion`.
* Use `cubic-bezier(0.42, 0, 0.58, 1)` for playful “rubber” ease.

---

## 7. Quick accessibility checks

* Run a contrast pass on neon text < 24 px—add outline or dark pill background where needed.
* Ensure keyboard focus states use the same neon palette plus a **2 px outline** for visibility.

---

### Deliverables checklist

* [ ] Global colour tokens updated & referenced.
* [ ] Google Fonts `Baloo 2` (display) and `Rubik Bubbles` (optional numerals) loaded.
* [ ] Upload card flip animation wired to “both files present” state.
* [ ] Neon button / toast styles implemented.
* [ ] Background SVG swirl & optional sparkle shaders added.
* [ ] Icon set swapped to rounded stroke variants.

Hit those bullets and the UI will scream playful quiz-show energy while staying clean and usable—**that’s TwangerWang!**
