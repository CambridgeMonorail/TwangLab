> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Product direction](roadmap.md)

# Navigator incremental roadmap

These design notes preserve the original exercise sequence. See [Up next](https://github.com/orgs/CambridgeMonorail/projects/1/views/2) for current delivery order.

The [full Navigator 2.0 brief](navigator-2-brief.md) preserves the original suggestions, examples, reference libraries and acceptance criteria. This roadmap orders them into changes that can be used and evaluated as soon as they land. Each row is a separate delivery candidate. The existing modes provide a baseline throughout.

For current lesson production, [write a song study](navigator-song-study.md), [check the example](leave-four-open.md#tablet-play-along) and [export the performance](export-play-along.md). For generated exercises, use [Present Navigator](recording.md#record-a-play-along) with an external recorder. Judge the exercise over a complete backing track: introduce a recognisable idea, vary it as sections repeat, develop the rhythm or register where it serves the music, and finish with a clear resolution. A full-track listening pass should establish whether a mode stays interesting beyond its first loop.

**Whole neck** is available for generated exercises. The following design notes describe the original plan. Let the player choose a starting position, then move through playable low, middle and upper positions as musical ideas develop. Start with a route through adjacent positions. Use repeated choruses or section changes as opportunities to revisit an idea in another register, stay with a phrase that needs room, or return to a familiar position for the ending. Give the player advance notice and enough time to shift. Evaluate the mode over a roughly six-minute backing track, listening for development across repeated sections and playing through each shift at the intended speed.

For the first route, aim for about 30 seconds in each position before stepping up to the next one. At the top, reverse the route and descend through the same positions. Align shifts to a nearby phrase or section boundary where possible, with an upcoming fret-range cue before each shift. On a longer track, start another ascent after returning to the starting position when there is room for another phrase.

## Play the phrase · 17 December 2026

Playback now offers Picked, Offbeat, Slide and Bend with continuous tab and optional guide. Advanced call and response stays in Connect chords. Present Navigator also works with the regular exercises. [Verification and recording notes](navigator-play-along-verification.md)

### Original scope

Drill pentatonic runs and chord triads through short melodic guitar phrases. Keep tab and the optional guide on every pass. Let players repeat a picked lick, vary its rhythm, slide into a note or try a bend with conventional tab. Reserve call and response for advanced practice. Verify a clean 16:9 TwangLab play-along for external recording. [Implementation brief](fresh-session-navigator-play-along-prompt.md)

Position selection, guide tone, Whole neck, offbeat pickups, some third targeting and motif variation, key suggestions and reduced-guidance turns are already available. See the [current workflow](navigator.md#practise-with-navigator). The original plan below records design intent and partial slices, not the current implementation checklist.

## Original starting point

- [PracticeFretboard](../apps/chord-overlay-maker/src/app/components/PracticeFretboard.tsx) starts in Pentatonic view with a range start of zero. It passes that start to Navigator, or the selected shape minimum in CAGED view. Triads view also supplies a three-string group. The connecting scale comes from the user selection or song key metadata.
- [Generation](../apps/chord-overlay-maker/src/app/utils/practiceNavigator.ts) enumerates five frets per eligible string. The default therefore confines every note to frets 0–4. The first anchor favours proximity to MIDI 55 alongside a rotating chord-tone preference. Later anchors favour proximity to their predecessor. There is no explicit open-string bonus. Equal scores keep the first enumerated candidate. Quantify the effect of scoring and ties separately from the hard window before changing weights.
- Roots and Triads start each chord at its root. Connect plans anchors first and adds pentatonic pickups toward the next one. Triads subdivides the chord span evenly. Connect uses fixed fractions of the span with a nearby-beat snap. The output is a flat list of timed positions and target flags, with no duration or phrase identity.
- [Scrolling tab](../apps/chord-overlay-maker/src/app/components/PracticeNavigator.tsx) uses the media clock and draws beat markers. [Existing tests](../apps/chord-overlay-maker/src/app/utils/practiceNavigator.spec.ts) cover determinism, playable targets and connectors, position and string restrictions, and several chart edge cases. Keep those checks as a baseline.

## Original first development cycle

Start with a small change to the current Connect exercise. Alternate a sparse opening with a later pickup into the next chord, using the existing notes, beat snap and tab. This gives the exercise a little space and a rhythmic answer before the larger slices below.

| Slice | What the guitarist gets | Evidence to ship |
| --- | --- | --- |
| 1 · Starting register | Fixed Open (0–4), Low (1–5), Middle (5–9) and Upper (12–16) positions. Follow fretboard keeps the original range and CAGED controls available. The first pitch is scored relative to the selected region. | Verify reachable chord tones and string constraints in all four positions. |
| 2 · Guide melody | A basic audible preview of the current exercise, with independent volume and mute. Schedule from the current note onsets, then consume proper durations when slice 3 lands. | Listen against the original recording where practical. Verify onset accuracy and that pause and seek clear stale scheduled notes. Can ship with the existing generator. |
| 3 · Rhythm | An opt-in rhythmic exercise using a few reusable patterns with mixed durations, offbeat starts, rests and sustained targets. Add the timing fields this needs and show the essential duration and rest cues in tab. | Verify variable beat spacing, irregular chord lengths, section bounds and documented fallback when beats are missing. Derive bars only when there is reliable meter and downbeat information. Listen to both versions. |
| 4 · Cross-chord phrases | One new melodic exercise that plans a destination across a chord change, then connects to it with playable notes. Start with triad fragments, pentatonic connections, common tones and semitone resolutions. | Use A–C–G–Em to check major and minor thirds, non-pentatonic targets and the distinction between a held note and a reattack. Verify the phrase can cross a change and try another candidate when the route is unplayable. |
| 5 · Motif and answer | Repeat a recognisable idea with an altered ending. Add phrase selection, preview and looping once phrase boundaries are available. | Verify rhythm or interval identity survives the variation and the new ending fits the destination harmony. Compare both phrases by ear and verify looping and seeking against playback. |

## Follow-on slices

The [target-note navigation brief](navigator-target-note-brief.md) proposes an educational progression from following roots to choosing your own route. Start with one small, audible exercise that deliberately targets the next chord’s third. In A minor pentatonic over Am–F–C–G, check that it lands on B over G while using the pentatonic scale for the connecting notes. Use C → B at the C-to-G change to verify a semitone resolution. Keep the target playable in the current position and use the existing Connect fallback when the third is out of reach.

Add common-tone, whole-tone and short pentatonic connections individually once the destination is easy to hear. Then try a target-only mode that shows the destination note, arrival time and fret range, with the existing tab available as a suggested route. The phrase variation work provides a way to carry a recognisable idea across positions. Horizontal routes, CAGED connections, strong- and weak-beat exercises and articulation can build on that without being prerequisites.

**Key suggestion for charts without metadata.** Use the analysed chord progression to suggest a key when the evidence is clear, and label the suggestion in Playback and the Editor. A saved key or manual scale choice takes precedence. On ambiguous progressions, ask the player to choose a scale. Use *I Wanna Be a Bluesman* as a regression case: B♭m recurs and closes the chart, with E♭m and Fm as the iv and v. The blank key currently falls back to C major pentatonic.

| Slice | Scope and dependency | Brief sections |
| --- | --- | --- |
| Register and neck routes | Build on slice 1. Add automatic starting-region comparison, custom ranges, string selections and CAGED hints. Ship adjacent-position connections first, then climb, descend, explore and return, horizontal, octave and full-neck routes as individual options. Use existing voicings where suitable for triad inversions. | 9–10, 15–18 |
| Rhythm and harmony vocabulary | Build on slices 3–4. Extend patterns in small groups, including triplets, swing, dotted rhythms, syncopation and density changes. Add anticipations, delayed and sustained resolutions, pedal notes, sequences, contour and tension treatment. Add extensions and local harmonic context for borrowed chords, secondary dominants and key changes. | 5–8, 11 |
| Search and scoring | Add only what a concrete exercise needs. Keep physical, timing and harmonic constraints explicit. Score a bounded set of playable candidates for resolution, identity, contour, rhythm and educational value. Compare weighted rules with beam search, dynamic programming or other search only when fixtures expose a limitation. Treat the brief's weights as hypotheses. | 4, 15–16 |
| Variation and retention | Build on slice 5. Add seeded regeneration and keeping a preferred exercise, then selected-phrase regeneration and related variations. Introduce transposition, rhythmic change, extension, truncation, octave shifts, reversal and chord adaptation as needed. Capture seed and settings when adding persistence and retain compatibility with earlier exercise data. | 7, 16–19, 25 |
| Guitar techniques | Start with same-string slides, then hammer-ons and pull-offs. Ship bends and releases, vibrato, and playable double stops individually with tab and preview support. Represent their timing and sounding targets as each needs them. | 12, 19–20, 22 |
| Styles and longer form | Introduce weighted melodic rock, blues and technical practice profiles as their vocabulary becomes available. Extend one- and two-bar ideas to four-, eight- and sixteen-bar development with call and response and changes in register, density and intensity. Add classic rock, indie, funk, country, jazz-inspired and progressive rock after listening comparisons. | 5–7, 13–14, 17–18 |
| Practice controls and presets | Expose objective, difficulty, starting position, style, navigation and density as they become useful. Add advanced controls and the six proposed presets as their constituent capabilities land. Keep an exercise usable with defaults. | 17–18 |
| Route guidance and education | Add advance position cues, phrase boundaries, motif and harmonic labels, and optional explanations derived from the generator. Extend fretboard overlays with current/upcoming positions and targets plus full-map, position, phrase and target-only views. Build Listen, Imitate, Vary and reduced-guidance Improvise on preview and phrase selection. Add optional metronome and better technique playback as required. | 20–24 |
| Optional symbolic provider | Revisit once deterministic generation, validation and mapping work on their own. Evaluate MIDI, ABC or structured events through the same checks. Review maintenance, licence and integration fit before adopting any reference library in the brief. | 26–27 |

## Evaluation at each delivery

### Connect play-test · 14 Dec 2026

Played the original A-minor 12-bar blues backing track in the integrated browser with the [first-chorus chart](fixtures/a-minor-blues-first-chorus.json). Checked Connect at 100% speed, A minor pentatonic, frets 0–4, from 0:18 through the turnaround near 0:33. The tab cues advanced from Am7 through Em7, Dm7, Am7 and E7. Seeking back to 0:21 restored the upcoming pickup and playback resumed through the Em7 change.

Compared both generators locally on the same chart and position with no beat grid supplied. The chord targets stayed at the same times. The revised line leaves one pickup before Dm7 and puts two later pickups into Am7, with the last at 0:28.36, about 0.43 seconds before the change. The previous line used two pickups in both spans. The spacing change was visible in the tab. This was a visual playback check and timestamp comparison, so the feel of the line played on guitar remains unverified. The check surfaced no clear timing issue requiring a rhythm tweak.

Keep a compact baseline with the eight progression categories in section 29 of the brief, including blues, borrowed chords and key changes. Start with fixed chart and beat fixtures plus representative saved output. Add tempo changes, missing beat data and string or fret restrictions as the relevant slice lands. Record chart, configuration, seed where applicable, and comparison notes. Keep recordings and audio exports outside source control. JSON, timestamp annotations and benchmark notes can live in the repository.

Check harmonic intent, physical playability, timing, reproducibility and the existing playback, overlay, lyrics and fretboard paths where affected. For audible changes, compare rhythm, resolution, development and playing comfort against the baseline. Use the results to decide which follow-on slice is worth doing next. Sections 28–32 of the brief hold the full testing and completion criteria.
