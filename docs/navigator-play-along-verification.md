> **Historical · Reviewed 29 December 2026** · [Archive](archive.md) · [Recording guide](recording.md)

# Navigator play-along verification · 17 December 2026

## Reproduce the lesson

Use the local Minor Blues Backing Track in A minor MP4 and [first chorus chart](fixtures/a-minor-blues-first-chorus.json). In Playback select Learn the A minor turnaround. Clear Mute guide tone and choose a comfortable Guide volume. Try the bend at 75% before recording. Choose Present Navigator and crop the recorder to the 16:9 frame with tab audio. Space plays or pauses, arrows seek and Escape returns to setup. Record four passes with no pointer movement.

The integrated browser was unavailable in this session. Chrome loaded the MP4 and chart, cued 28.793 s at 75% and played through E7 at 31.208 s, the high E fret 5 landing at 33.599 s and the wrap. The chart has no beat grid or final boundary. Reusing the 2.391 s E7 length gives a loop end of 35.990 s. The high A sustains before a G–E–C–A descent. At 75% each pass takes about 9.60 s.

## Musical checks

Divide each lead-in and dominant into quarters. Accept detected pulses within one fifth of a quarter of each interior division. Keep chord changes fixed. Pick A3, C4, D4 and E4, rest on beat four, then E4, G♯4 and B4, resolving to A4. The G string slide from 5 to 7 and bend at 7 to the pitch of 9 each raise one voice two semitones. The bend target gets no separate fret chip or attack. Offbeat delays the entrance by half a beat and holds E longer. The descent uses B 8–5, G 5 and D 7 when consecutive eighths allow at least 250 ms. Otherwise A sustains alone.

## Automated checks

Run with Node 24 and the pnpm version pinned in [package.json](../package.json).

```sh
pnpm exec vitest run --config apps/chord-overlay-maker/vite.config.ts turnaround navigatorGuide practiceNavigator beatLoop
pnpm test:e2e song-library --project=chromium --workers=1 -g 'Navigator|tutorial|guided slide'
pnpm validate
git diff --check
```

The Chromium checks cover the original chord-only tutorial, Follow roots, title visibility, a continuous guided slide, separate advanced call and response, seeking, repeat entry, media identity and restoration. The frame bounds were checked at 1280×720, 1920×1080 and 800×450. The guide checks count oscillator starts and verify pitch ramps and release times. They cannot judge guitar technique.

## Recording review

Chrome played the local MP4 with Picked at full speed and Bend at 75%. For the private sample, a separate tab recorder captured Slide and an original synthesized backing at normal speed. The first pass had a 266 ms video stall. Trimming that pass left four continuous repeats. The retained source section had no frame gaps over 100 ms.

Reopened the 29.22 s MP4 at 960×540, 30 fps with stereo audio. Checked six strings, 5/7, rest, E major triad, A landing and the G–E–C–A descent. The four high A crossings were near 5.03, 12.37, 19.63 and 26.90 s. The 440 Hz attacks were near 5.08, 12.40, 19.68 and 26.96 s using 40 ms audio windows. This measures approximate capture timing. Device and recorder latency can vary.
