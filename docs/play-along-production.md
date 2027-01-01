# Building a TwangLab guitar or bass play-along

[Back to documentation](README.md)

Start here when planning a lesson, debugging Navigator timing or preparing a performance for TwangLabStudio. This guide records what we learnt from [Leave Four Open](leave-four-open.md), reviewed 18 December 2026. Its [chart](fixtures/leave-four-open.json) is a working pattern for a teacher-written part.

## Reuse a recording for bass

Follow the [four-string production workflow](bass-production.md) to compare MIDI with the actual take, make a bass-free backing and prepare a guided pass and a player-only pass. Check the lower edge of the low E marker in both preview and video. Give the next editor a separate MP4 and matching JSON for each pass.

## Choose one thing the guitarist can hear

Write down the physical move and its musical payoff. For *Leave Four Open*, play E on the B string at fret 5, then find the same E on the G string at fret 9. The second fingering puts G♯ and B within reach as the band changes to E7. The rest on beat four buys time for the shift.

Choose one bar that makes the idea audible. Use it in the opening demonstration, the scrolling tab and the practice instructions. A listener should be able to sing the example back before picking up the guitar.

| What happened in the pilot | What to do next time |
| --- | --- |
| The full Suno mix had a lead solo. The player saw a different melody even with the guide muted. | Reserve space for the student from the arrangement stage. Check a lead-free mix with the guide both on and off. |
| Gold notes were visible, but their purpose was unclear. | Explain that gold marks selected chord tones. Let a passing note connect two targets. Use a separate moving highlight to show **when** to play. |
| The opening chords were hard to hear in the sparse backing. | Play just the relevant changes, with bass and upper notes visible. Leave narration out of the example. Describe those bars accurately as an excerpt. |
| A short repeating clip tested mechanics but gave little musical development. | Keep the useful loop for practice. Develop the same idea through rhythm, register, harmony and a return home across a complete song. |
| The prompt advanced while a note was ringing. | Display the sounding note through its sustain. Clearly label a preview during a rest. Seek into a long hold after the fret number has scrolled away. Check that the white line still reaches the playhead. Step through a short rest and check that **Now** changes to **Next** at release. |

## From song brief to practice part

1. **Prepare the music.** For Suno, supply a separate MIDI reference, a structure sheet with section names, bar counts, chords and optional lyrics, and a separate style prompt. Lyrics can teach the move or rhythm. Specify where vocals and fills should leave space. Keep source and usage records with the media.
2. **Choose a take by playing along.** Listen for a steady pulse, an intelligible change and a gap for the demonstrated move. Save the original and aligned stems. Prefer lossless sources when available. Keep the same time origin when mixing. Check for residual solos in other stems and for missing rhythm parts after muting guitar.
3. **Chart the finished recording.** Measure the first downbeat, first played note, section changes and ending. Check bass and upper voices together. Use several timing anchors and listen for drift, breaks and a slowing ending. Treat proposed chords, generated MIDI and lyrics as clues. Mark uncertain voicings in the lesson notes.
4. **Write a playable melody.** Start with a picked motif. Vary its rhythm with pickups, rests and sustained notes before moving it up the neck. Identify chord targets outside the pentatonic scale. Check the actual strings and position shifts on guitar. A study can simplify a recorded idea. Label it as an arrangement. Automated solo transcription remains later work for advanced lessons.
5. **Keep the player playing.** Keep scrolling tab and the optional audible guide available on every pass. A selected lick repeats until the player changes it. Reserve silent turns for explicitly selected advanced call and response. Offer a slower practice pass before full tempo. For a companion rhythm lesson, reuse the verified changes and show playable chord shapes with the melodic guide off.

## Author and check the chart

Start with the [two-bar lesson and field guide](navigator-song-study.md). It explains what to write, what the map derives and [which JSON to keep](navigator-song-study.md#which-json-should-i-keep).

Use the [JSON schema](chord-data-schema.json) and [pilot fixture](fixtures/leave-four-open.json). The optional `study` travels with `chords` and `metadata`. Use recording seconds throughout, keeping each study list in strictly increasing time order.

| Field | Meaning |
| --- | --- |
| `study.beats` | Actual beat times for grid lines and A/B snapping. Include useful ending boundaries. |
| `study.sections` | Each `time` and short `cue` drives a jump point and teaching prompt. Keep cues within 32 characters. |
| `study.notes` | Each note has `time`, `duration`, `string` (1 high E to 6 low E), `fret` (0–24) and boolean `target`. Keep the written line monophonic. |

Check each gold target against the chord at its attack. The standard-tuning mapping derives pitch from the fingering. The separate turnaround exercise supports single-attack slides and bends. The current study importer has no motion field, so check the format before promising those articulations in a song chart.

## Verify playback before recording

- In **Setup**, pair the new backing and its JSON. Choose **Playback → Play song study**, jump to the example, set A/B, snap to beats and enable Loop. Try 75% and 100%. Listen across at least two wraps. Check the first attack, a held note, a short rest, a change of position and the last note before B.
- Watch the map at both ends of a shift. Name the exact landing string and fret, then change the cue on the return. A cue persists until the next section. Check that gold in the tab marks the chosen landings while gold on the map shows the available chord tones.
- Use one active player. If the music sounds doubled, pause it, check other players and the guide mute, then audition the backing by itself. A competing recorded solo can sound like a second player.
- If timing feels wrong, compare the chart timestamp, the crossing on the canvas, the **Now** label and the audible attack. Check a seek and a speed change. A prompt measurement alone cannot establish speaker latency. Use the integrated browser first. Compare another browser only when useful and record the actual test conditions.
- For the full take, disable Loop, reset to 0:00, confirm the speed, guide level and song title, then select **Present Navigator**. The default tutorial recording view is for chords alone. Preserve the final decay.

### Where to look in the code

Paths below are under [the app](../apps/chord-overlay-maker/src/app/).

| Concern | Starting point |
| --- | --- |
| Import, validation and pitch | `utils/validation.ts`, `utils/songStudy.ts`, `types/data.ts` |
| Triads, shared notes and five-fret map | `utils/navigatorHarmony.ts`, `components/NavigatorHarmony.tsx` |
| Shared tab drawing and offline frames | `utils/tabPainter.ts`, `utils/offlineStudy.ts` |
| Moving tab and prompt timing | `components/PracticeNavigator.tsx`, `utils/mediaFrames.ts`, `context/playbackClock.ts` |
| Guide, output latency and attack envelope | `utils/navigatorGuide.ts`, `utils/electricGuitar.ts` |
| Loop selection and playback | `components/PracticeLoopControls.tsx`, `components/VideoPlayer.tsx`, `utils/beatLoop.ts` |
| Practice settings and clean presentation | `components/PracticeFretboard.tsx`, `components/PlaybackView.tsx`, `components/VideoContainer.tsx` |

Keep frame painting on the media clock. Update React study labels locally at cue boundaries, with a timer that checks the real media position if a frame is late. Avoid rerendering the entire practice panel per tick. Schedule Web Audio ahead, compensate for reported output delay in wall-clock seconds, and cancel pending voices on interruption. Recheck these behaviours after transport changes.

From the repository root, run the relevant checks when modifying the app.

```sh
pnpm exec vitest run --maxWorkers=3 --config apps/chord-overlay-maker/vite.config.ts songStudy offlineStudy practiceNavigator navigatorGuide turnaround beatLoop PlaybackIsolation chordSchema
pnpm test:e2e song-library --project=chromium --workers=1 -g 'Navigator|tutorial|guided slide|song study'
```

## Hand off a complete performance

TwangLab supplies a continuous 16:9 performance with embedded backing and guide, plus the matching chart. TwangLabStudio adds the lesson introduction, one count-in, reusable outro and chapter markers. The app stays independent of Studio. When working in Studio, consult its own `docs/song-playbook.md` and `docs/navigator.md` for current assembly instructions.

For a written song study, use [offline MP4 export](export-play-along.md). Save the render chart in Playback, check a preview, then export the full performance at 100%. For live capture, match the editor's frame rate before recording. For the pilot, use [these export settings and timing checks](leave-four-open.md#video-handoff). Check a short preview through the first few notes before committing to the full edit. Preserve picture and sound together, avoid doubling either audio part, and measure the finished mix. Preview the tab at phone size and check the closing screen has space for the next video.

When checking live guide timing, start from pause and play across two loop wraps at both speeds. Check the opening attack and the return separately. If startup stalls, trace the audio device latency query as well as the media events. See the [Leave Four Open guide startup checks](leave-four-open.md#guide-startup).

## Learn from every lesson

Every lesson is a learning opportunity. Always write down useful discoveries as you go, including things that sounded wrong or confused the player. Before finishing, create or update `docs/<song-slug>.md` using the checklist below and add a link here. Record the exact bar or time, the symptom, the change and how you checked it. Separate listening feedback from measured results and flag open questions. Move repeatable advice into the relevant section of this guide or the [export guide](export-play-along.md).

### Lesson notes

- [Checking a bass draft for fast moves](bass-batch-01.md) compares quick fret changes with string skips. Try both hands before approving the part.
- [You Don’t Need to Go Fast](you-dont-need-to-go-fast.md) shows how to account for an existing lead-in, remove doubled bass octaves and separate player display timing from recording alignment.
- [Bass Crossing](bass-crossing.md) covers four-string tab. Check guide attacks against the moving highlight at both speeds, including the return to the first note.
- [Leave Four Open](leave-four-open.md) covers removing a competing lead, [checking tablet shift cues](leave-four-open.md#tablet-play-along) and [measuring playback](leave-four-open.md#landscape-playback-profile). To [check a saved render chart](leave-four-open.md#render-chart-verification), choose a non-default guide level and omit `--guide` for the preview. Confirm the level in the JSON beside the MP4.

### Copy into the next lesson's notes

```md
# Song and skill
- What the player does and what they should hear
- First string, fret, entry beat and demonstration bar
- Tuning, key, metre, measured tempo and uncertain changes
- Mix version, omitted parts, timing origin and matching chart
- First downbeat, first attack, shift, rest, ending and A/B points
- Speeds, guide level, listening results and remaining issues
- Performance filename, duration, frames, frame rate and audio format
- Edit version, performance offset, count-in, outro and chapter checks
- What changed after review and what still needs testing
```

Keep recordings, MIDI, stems, excerpts and renders outside the checkout. Commit only suitable text, timing data, tests and derived chart JSON. Keep private production details with the production project.
