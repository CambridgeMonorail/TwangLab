> **Historical · Reviewed 29 December 2026** · [Archive](archive.md) · [Issue workflow](../AGENTS.md#github-issue-workflow)

# TwangLab interface review

14 December 2026

## Method

Impeccable 4.13.14 was installed for Codex in this project with automatic hooks disabled. The critique used two independent reviewers before the technical audit. The child sessions could read source but had no integrated-browser access. The parent inspected the rendered app in Codex at 1280 and 390 CSS pixels with the local A-minor blues MP4 and annotated chart open. The source detector scanned the app and returned zero findings. The integrated browser exposes read-only evaluation, so the live detector overlay was unavailable.

The critique scored 19/40 across Nielsen’s heuristics. In rubric order the scores were 2, 3, 1, 2, 2, 2, 2, 2, 2, 1. A/B terminology, the saved library and the latest-analysis disclosure fit the way musicians practise and correct charts. The main friction was alternation between listening and editing, followed by finding the right controls on a narrow screen.

The technical audit scored 12/20. Accessibility 2, performance 3, theming 3, responsive layout 2, and implementation integrity 2. The interface has a recognisable dark practice surface, but disconnected tab semantics, invisible picker focus and nested interactive elements fail the integrity check. Each page fit within the measured 390 px document width, but the recording and song overlays visibly overlapped, and the Editor heading was squeezed by its toolbar.

## Findings

| Surface | Severity | Observation and reproduction | Proposed fix |
| --- | --- | --- | --- |
| Shared navigation | P1 | Inspect any tab. Radix controls point to missing panels. | Connect the five tab controls to their panels and use a named tab list. |
| Shared layout | P2 | Open any page at 390 px. The masthead takes a large share of the first screen. | Retain the wordmark and tagline with less vertical space. |
| Setup | P1 | Tab to either picker. The focused file input is transparent and its card has no focus cue. | Show a ring around the active picker and associate the format hint. |
| Setup and library | P2 | Start empty, then open the blues MP4. The empty library precedes upload, and loaded media repeats generic readiness without a filename. | Put an empty library after setup, retain saved songs near the top, and show the actual recording name. |
| Playback and Editor preview | P1 | Open the blues chart and recording at 390 px. Two title overlays collide and obscure the top of the video. | Give recording details their own space away from the song overlay. |
| Playback and Editor preview | P1 | Tab to the seek slider. It has no accessible name and uses an 8 px track as its hit area. | Label the slider, announce elapsed time, and enlarge the target. |
| Playback | P2 | Open Playback and try to practise a section for the first time. A/B controls provide little guidance. | Add a practice heading and a short instruction next to the controls. |
| Chords | P1 | Activate a chord card. Playback remains out of view. A chart-only card makes the same promise without a recording. | Open Playback at the chord’s first occurrence when media is available. Keep chord-only cards available as reference. |
| Chords | P2 | Open Chords before loading a chart. The copy refers to detection and only explains import. Development also shows diagnostic instructions. | Describe both ways to add chords, make the grid fluid and remove developer copy from the page. |
| Editor | P1 | Open a loaded chart and inspect its timeline. The seek buttons contain timestamp buttons and inputs. | Make time editing and seeking sibling controls. |
| Editor | P1 | Edit a chord, switch to Playback, then return to Editor. The draft is reset on mount. | Keep edits when switching tabs and clear the draft when replacing the source or chart. |
| Editor and export dialog | P2 | Open Editor at 390 px, then Export JSON. The toolbar squeezes the heading. The modal lacks a description or explicit return focus. | Wrap the toolbar, describe the modal and restore focus when it closes. |
| Help | P2 | Open Help while learning the app. It starts with the JSON format and omits practice and editing instructions. | Start with the musician’s workflow and keep the format examples below. |

Questions skipped: the brief sets the implementation priorities and asks for one consolidated report.

## Changes and verification

- **Shared navigation and Setup.** All five pages now have labelled tab panels. Setup puts the recording picker ahead of the empty library, identifies the loaded file, shows keyboard focus on the pickers and retains import error messages. Checked ArrowRight tab navigation and the computed keyboard focus outline on the recording picker. Help starts with opening, practising and correcting a song.
- **Playback and Chords.** Recording details sit above the player and the seek slider has a larger target and a spoken time value. Chords opens Playback at the requested timestamp. The local A-minor blues MP4 landed at 31.208 s from the E7 card, rendered the canvas, and advanced at 75%. At 1280 and 390 px, all five views had a matching labelled panel and no horizontal document overflow, both with the imported MP4 and the reopened MP3. No nested interactive controls remained in the Editor.
- **Editor and export.** Imported the A-minor blues chart, changed the second chord, switched to Playback and returned to the retained draft. Saved the edit and verified the new value in the JSON preview. Escape closed the dialog and focus returned to Export JSON. Downloaded and reimported the corrected JSON and confirmed the second chord was still Am. Saving an invalid draft now gives the first validation error.
- **GX10 and library.** In Codex, the Dm backing-track MP3 showed upload and analysis progress, opened in Editor and appeared in Song library. Playback restored beat-aligned markers at 0:04.458 and 0:08.824, 75% speed and an enabled loop after reopening. At 75%, the sampled audio clock advanced to 8.796 s, wrapped to 4.758 s and advanced again. The documented default GX10 listener returned an empty HTTP reply. Verification used a temporary local tunnel to the working GX10 listener on port 8767 and a separate app origin.
- **Automated checks.** All 43 Vitest application tests and two Python adapter tests passed. The Playwright setup smoke test passed on Chromium, Firefox and WebKit against the production preview. Its scaffold assertion now checks the TwangLab heading and selected Setup panel. The Vite production build passed with the existing bundle-size and Browserslist warnings. The Impeccable source detector again returned zero findings.

## Landscape playback verification

- At `localhost:4200`, the integrated browser reopened the analysed A-minor blues MP4 with the saved correction and practice settings. Before the change, adjacent blocks overlapped Am7 in the turnaround at 390 CSS px and in 844 × 390 landscape. After the change, Am7 was readable at both sizes and desktop still showed earlier and upcoming chords where they fit.
- Keyboard controls paused and resumed Playback and moved the paused seek slider. At 75%, the saved 0:28.793–0:35.991 loop showed E7 around 0:31.474 and Am7 around 0:34.054, then highlighted Am7 at A on return to 0:28.793. The Editor preview showed E7 at an exact paused seek to 0:31.208 with diagrams off and Am7 at 0:33.599 with diagrams on. A viewport resize retained the loaded recording.
- Played the original **GELLER – Initial Reaction** MP4 with the [chordotomy benchmark chart](fixtures/geller-initial-reaction-chordotomy.json) at 100% and 844 × 390 CSS px. During one uninterrupted pass, the yellow active label was readable for Bm (cue 2:59.978), G/B (3:00.791) and C (3:01.626). On the initial layout, G/B disappeared during Bm. With the shorter, steady window, Bm previewed G/B, G/B previewed C, and C previewed G. The opening also stayed readable through N.C. → G → G/D → G, with D/A shown in an explicit Next cue when it was beyond the visible timeline.
- The landscape browser regression imports a dense chart with 100 ms changes around `Cmaj7#11/G`, checks the active text in Editor and Playback, and exercises seeking, A/B markers, the diagram toggle and a desktop resize. The regression generates its silent recording in memory. Physical phone and screen-reader use were unavailable for this pass. The seek slider did not respond to ArrowRight in touch-emulated WebKit. The integrated browser responded to ArrowRight, and the cross-browser regression uses the Editor’s keyboard seek buttons.
- All 48 Vitest tests and the production Vite build passed. The six existing Playwright checks and the three focused landscape checks passed against the production build across Chromium, Firefox and WebKit. The build retained its existing Browserslist and bundle-size warnings.

## Active chord fingering verification

- **Baseline, one Chrome session.** A generated silent WAV and an 18-symbol chart exceeded the old eight-image limit for complex songs. All 18 first paused visits drew their active labels but still lacked active diagrams after a one-second assertion window. Revisiting G drew the cached image. After importing a second chart in the same tab, a paused seek to F#m7b5 drew a diagram, N.C. drew only its label, and Am7 missed the one-second window. The old cache rejected new images at capacity and let upcoming chords compete for slots. The async image callback populated the cache without repainting the paused canvas.
- **After the fix, one Chrome session.** All 18 first visits drew a diagram. The measured interval from first active label to diagram was 237 ms for cold G, 25–57 ms for the other first visits in that chart, and 6 ms on revisiting G after eviction. F#m7b5 took 39 ms after changing charts. The shared overlay draws only the active fingering and keeps the immediate next label. A decoded-image cache holds 12 recent results, including unavailable results, and a single pending load avoids a backlog during rapid seeks. A completed load redraws the latest active chord. C6add9 and N.C. retained their labels with no diagram.
- **GELLER, integrated browser at 844 × 390 and 100%.** Played the original MP4 from Downloads with the [chordotomy chart](fixtures/geller-initial-reaction-chordotomy.json). The opening G → G/D → G and the Bm → G/B → C passage around 3:00 showed the diagram and active label together. G/D has a supported shape with low E and A muted. G/B has a supported shape with low E muted and B on the A string. Both displayed their starting fret. At N.C. the label and playhead remained visible with no fingering.
- **A-minor blues, integrated browser.** Reopened the analysed MP4 from Song library with the saved 75% rate and enabled 0:28.793–0:35.991 loop. Exact paused Editor seeks drew E7 at 0:31.208 and Am7 at 0:33.599. Playback resumed at 75% and the sampled clock wrapped from 0:36.102 to 0:28.793, where the Am7 diagram was visible. Confirmed diagrams off and on and resized from 844 × 390 to 1280 × 900 while paused. The saved chart and practice settings were left intact.
- The browser regression covers the cold load, 18 distinct chords, an evicted chord revisited, a second chart, a seek while a decode is pending, and switching Editor to Playback with the diagram toggle. The generated recording stays in memory. The latency samples are from desktop Chrome. In the concurrent suite, the first G/D in the second chart took 412 ms. A cold decode can leave the symbol on its own briefly. Physical phone and screen-reader coverage remain open.
- All 48 app tests, 22 utility tests, and four Chrome Playwright checks passed. The production Vite build passed with the existing Browserslist and bundle-size warnings. ESLint reported zero errors and the existing unused-type warning in the fingering mapper.

## Tutorial recording view verification

- At 1280 × 720 in the integrated browser, the original GELLER MP4 and [chordotomy chart](fixtures/geller-initial-reaction-chordotomy.json) filled the 16:9 frame. With the title hidden and playback at 100%, samples at about 0:02.468, 0:03.287, and 0:04.077 showed G, G/D, and G with their corresponding fingerings, the immediate next cue, and the visible playhead. With the title enabled, the frame showed the chart title above the video. At 960 × 540, the same recording showed Bm → G/B → C with matching fingerings and next cues around 3:00.
- Paused with Space, sought from about 0:04.324 to 0:05.324 with ArrowRight, resumed with Space, and pressed Esc while playing. Playback reopened with transport and practice controls and continued from the same position. ArrowLeft also sought back while paused.
- The browser regression checks 1280 × 720 frame dimensions, the current and next chord drawings, a supported inversion diagram, the playhead, keyboard transport, title visibility, and focus restoration. It uses generated silent audio in memory. ESLint, all 48 app tests, all five Chrome Playwright checks, and the production build passed. Physical-device and screen-reader checks remain open.

### Expanded tutorial chord preview

- In the integrated browser, played the original GELLER – Initial Reaction MP4 from Downloads with the [supplied chart](fixtures/geller-initial-reaction-chordotomy.json), title hidden, and speed at 100%. At both 1280 × 720 and 640 × 360, paused seeks to 3:00, 3:01 and 3:02 and uninterrupted playback around those times showed Bm → G/B → C. The chart changes occur at 2:59.978, 3:00.791 and 3:01.626.
- The active symbol, fingering and playhead shared the left anchor at x = 128 and x = 64 respectively. The Bm playback sample at about 3:00.23 showed the distinct Next G/B cue followed by C, G, D, B, C, A and C at 1280 × 720. At 640 × 360 the same sample showed Next G/B, C, G and D. The visible symbols were legible, in order and fully inside the frame. A seek to 4:40.1 showed the final active block with an empty preview.
- The tutorial regression covers multiple cues at 1280 × 720, a shorter preview at 640 × 360, an advancing keyboard seek and a seek beyond the last chord. All 48 app tests, ESLint and the Vite production build passed. The full Playwright run across Chromium, Firefox and WebKit had 14 first-run passes and one Chromium practice-loop check that passed on retry. The tutorial regression passed on the first run in all three browsers.

### External recording check

- 14 Dec 2026. Fetched `origin/main` at PR #6 merge `85337fe`. The checkout matched its tracked tree and the Vite production build passed. Previewed that build at `localhost:4200` with the original Downloads MP4 and the existing chordotomy fixture.
- Live framing and overlay readability passed at 1280 × 720 with the title hidden and speed set to 100%. Paused samples at 3:00.400, 3:01.400 and 3:02.400 showed Bm, G/B and C with their corresponding fingerings, the playhead and next cues G/B, C and G. The chart marks the changes at 2:59.978, 3:00.791 and 3:01.626.
- The production build also passed all 48 app tests. Desktop Chrome loaded the same source and chart through the native file picker. Two ScreenCaptureKit takes with system-audio capture were effectively silent. The built-in macOS recorder stopped after 0.05 s with BlackHole selected.
- The usable take is `geller-tutorial-720p.mov` (12.83 s, 1280 × 720, H.264 and stereo 48 kHz AAC). A local recorder used ScreenCaptureKit to crop the Chrome presentation, captured the installed BlackHole 2ch input through AVFoundation on the same timeline, and requested 30 fps. About 3 distinct frames per second reached the file, with no writer backpressure reported. The continuous take was trimmed at the end without re-encoding. External Headphones were restored before reopening the file in QuickTime Player.
- Framing and overlay readability passed. There was no browser or desktop UI in the checked frames. Bm, G/B and C first appeared at approximately 1.35 s, 2.40 s and 3.12 s in the movie. The diagrams, next cues G/B, C and G, and the playhead agreed with the chart.
- Song audio passed the signal check. The AAC track matched the source waveform at multiple points and measured −15.8 dBFS mean and −0.9 dBFS peak. QuickTime playback started successfully. Direct listening was unavailable in this session.
- A/V sync is inconclusive by ear. The green lighting shift behind the band around the C change and a strong audio attack at about 2.76 s were recognizable markers for comparison against the source. Matching the picture and waveform independently estimated an audio lead of roughly 0.21 s, below the roughly 0.33 s interval between captured frames. That estimate is too coarse to establish perceptual sync. No app regression was reproduced.

## Landscape practice fretboard

- Playback opens with the recording and transport. The large title and tagline appear on Setup, and the other workspace tabs use compact navigation.
- The optional fretboard sits across the top of the video in Playback. CAGED shows one of five movable major voicings and uses the relative major for a minor pentatonic selection. Triads show the charted chord’s root, third and fifth in the selected inversion and adjacent string group. Pentatonic shows the selected scale as notes or degrees. The legend beside the scale name explains filled current-tone markers, dashed next-tone outlines, and the asterisk for chord tones outside the selected scale.
- In the integrated browser at 844 × 390, GELLER – Initial Reaction played with all six strings at the top and the chord strip and fingering at the bottom. Seeking and playing advanced the chart cues, and switching CAGED and Triads kept the same current and next chord context.
- Automated coverage includes standard tuning, movable CAGED voicings, triad inversions, an outside-scale F and B, seek and end-of-chart behavior, and returning from the tutorial frame. The final legend regression passed in Chromium, Firefox and WebKit. All 52 app tests, ESLint and the Vite build passed. The full browser suite had 17 first-run passes and one WebKit editor seek check that passed on retry.

### Navigator practice tab

- In Playback, open the practice fretboard and enable **Show Navigator practice tab**. The six-string tab appears between the fretboard and chord strip. Both playheads share a left-side anchor and scroll at the same rate. Labeled Current and Next fingerings sit beside the right end of the tab so the player can prepare the next shape. The **Generated practice line** label identifies the notes as an exercise.
- **Connect chords** uses selected pentatonic notes as pickups and resolves onto a charted triad tone at the change. The target may be outside the scale. **Follow roots** and **Follow triads** provide simpler exercises. The generator uses a five-fret span from the selected position, respects the selected strings in Triads view, and uses charted beat markers when available.
- Verified with GELLER – Initial Reaction in the integrated browser at 844 × 390. The video, chord strip, fingering, practice tab and transport were visible together. The tab moved with the recording through playback and updated on paused seeks. The Navigator regression passed in Chromium, Firefox and WebKit, covering aligned playheads, current and next fingerings, seeks and loop wrap at 75% speed. All 55 app tests, ESLint and the Vite build passed.

## Remaining findings and coverage

| Priority | Finding or coverage gap | Reproduction and follow-up |
| --- | --- | --- |
| Next task | The documented GX10 listener returned an empty HTTP reply. | Use the documented tunnel and send a status request to the default port. The alternate listener on GX10 port 8767 served a real MP3 analysis during the review. Restore the supported path and verify an MP4 job from the normal app address. |
| P2 | Reloading immediately can interrupt writes for speed or loop settings. | Change speed or toggle Loop and reload before the library write finishes. Reopening can restore the previous value. Show when the save is pending, when it finishes and when it fails. |
| Unverified | Physical touch and screen-reader workflows. | Test recording selection, seeking, A/B markers, active chord information, draft edits and export focus on a physical phone and with a screen reader. Prioritise any task blocker found. |
| Unverified | Storage quota failure when saving media, edits or practice settings. | Use a disposable browser profile with constrained storage. Verify recovery feedback and confirm an existing saved chart can still reopen after a failed write. |

See [Up next](https://github.com/orgs/CambridgeMonorail/projects/1/views/2) for the order of work.
