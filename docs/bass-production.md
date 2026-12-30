# Build a bass play-along from an existing recording

[Documentation](README.md) · [Production guide](play-along-production.md) · [Try a four-second example](bass-crossing.md)

A useful first lesson gives a bassist one job. For example, hold the groove through a chord change, then repeat it with the bass removed. Start with two bars. Expand to a full song when the player can hear the entrance and follow the return.

**What works today.** Navigator plays a written four-string part with synchronised tab, fretboard, guide and A/B looping. It exports a performance video with a matching chart. Prepare the mix in your audio editor. [Align MIDI in Setup](#align-bass-midi) before choosing frets. Playback and export still need a recording and a [written study](navigator-song-study.md).

## Choose the best source

Use music you own or have permission to adapt and distribute. Record the exact take, revision, permissions and available assets with the production project. Keep recordings, stems, MIDI, render charts and movies outside Git. Separate a reviewed lesson chart from source drafts and exported copies.

| What you have | First step | What to check |
| --- | --- | --- |
| Bass stem and MIDI | Solo the stem and compare the MIDI in a piano roll. | A writing reference may differ from the recorded take. Check octaves, pickups and the last release. |
| Bass stem only | Loop a short phrase and write down its attacks, releases and pitches by ear. | Listen for ghost notes, slides and bleed. Flag uncertain notes. |
| MIDI only | Match the notes to the actual recording and check the tempo map. | Confirm a usable backing without bass exists before offering a player-only pass. |
| Full mix only | Start with a short, clearly labelled arrangement or request aligned parts. | A muted guide leaves the original recorded bass audible. |

For example, the [Leave Four Open mix notes](leave-four-open.md) list the bass separately. Start from the aligned stems. The guitar lesson removed the guitar, so copying its backing would leave the bassist competing with the recorded bass.

## Align bass MIDI

1. Choose the reference recording in **Setup**. Open **Align bass MIDI** and select a local .mid or .midi file. Choose one track and channel. Use format 0 or 1 with PPQ timing, up to 2 MiB, 256 tracks and 100,000 events. Channel 10 is skipped as percussion. For audition, use browser-decodable audio up to 128 MiB. Try WAV if decoding fails.
2. Listen at **Early**, **Middle** and **Late**. These sample the first, middle and last notes when available. Use **Hear** on individual rows for a clearer attack. Toggle **Include MIDI guide** to compare with the recording alone. Each preview starts up to one second before the attack and continues up to three seconds after it.
3. Enter the matching attack times from your recording in seconds. If the MIDI attack is at 0.250 and the recorded attack at 0.375, enter an offset of 0.125. A negative offset moves the guide earlier. **Reset timing** restores the source clock. A spread over 50 ms between the measured gaps flags possible drift. Check the take and tempo changes before adjusting individual notes.
4. Compare the octave with the solo bass by ear. An entire part at E2 or higher may be written an octave up. This heuristic can miss mistakes and flag genuine high lines. Check overlaps, notes outside MIDI 28–67, clipped pickups, slides, bends and pedal holds. Timing follows note-on and note-off events. Controller changes and expressive techniques need ear review.
5. **Save bass draft** before switching parts, recordings or tabs. Keep the original MIDI alongside it outside Git. The JSON records the source track and channel (one-based), sounding MIDI pitch, original and adjusted attack seconds, duration, warnings and measured anchors. No notes are quantised, folded or approved. Choose positions directly below the MIDI table or reopen the saved draft under **Open a saved bass draft**. To realign, reopen the original MIDI and reapply the saved offset.

**Entry comparison.** In a local Chromium automation check with a known 125 ms offset, importing and selecting the three-note [test phrase](../apps/chord-overlay-maker-e2e/src/bass-midi.spec.ts) and typing the offset took 0.49 s. Typing three equivalent pitch, attack and duration rows into a blank text area took 3.92 s. Both used 90 ms per keystroke and produced attacks at 0.375, 0.875 and 1.375 s. This single run excludes finding files, listening and correcting by ear. It measures input overhead only.

## Choose bass positions

1. In **Setup**, choose the matching recording. Load a chord chart first if available. **Choose bass positions** uses the loaded chords, metadata and existing study grid and cues. Without a chart it uses N.C. and a single section.
2. Read the suggested string and fret alongside each sounding pitch. The mapper considers the whole phrase and favours small shifts, adjacent strings and lower frets. It allows more movement after a rest. Check short attacks, slides, muted notes and large shifts yourself. Resolve overlaps or out-of-range pitches in the source before retrying.
3. Choose another position to lock it. Tick **Lock** to keep a suggestion. Unlock to let the surrounding phrase influence it again. Mark **Gold** only on landing notes you want to teach. Confirm your review and **Save bass chart** before changing files or leaving Setup. The chart saves the resulting positions and targets. Session locks are temporary.
4. Open the new chart under **Chord Data** with the same recording. Choose **Playback → Play song study**, unmute the guide and compare 75% with full speed. Check the four rows and deliberate gaps. Save a render chart for the [offline export](export-play-along.md).

## Prepare one phrase

1. **Keep a common clock.** In your audio editor, line up the master and all stems at recording zero. Keep opening silence and the fade. Compare the first downbeat, a mid-song change and the last clear attack. Correct a constant offset once. If the gap grows, revisit the take and tempo map.
2. **Make the backing.** Keep a reference mix with the original bass. Bounce a second mix without it, keeping the drums and useful harmonic parts. Check both mixes at the same timestamps for bleed, clipping, missing instruments and equal duration.
3. **Choose playable positions.** Use sounding pitch. The same A1 can be open on string 3 or fret 5 on string 4. Try the preceding and following notes before choosing. Keep deliberate rests. Label any simplified rhythm or substituted technique as an arrangement.
4. **Write the part.** Set `study.instrument` to `"bass"`. Use one note at a time, frets 0–24, recording seconds and deliberate gold targets. Follow the [example chart](fixtures/bass-crossing.json). A chart without the field plays as guitar.

| Tab row from top | String | Open pitch | Sounding MIDI |
| --- | --- | --- | --- |
| 1 | 1 | G2 | 43 |
| 2 | 2 | D2 | 38 |
| 3 | 3 | A1 | 33 |
| 4 | 4 | E1 | 28 |

## Check the handoff

Load the bass-free mix and study in **Setup**. Choose **Playback → Play song study**. Clear **Mute guide tone** and set a comfortable level. Set A at the entrance and B at the next phrase. At 75% and 100%, check the first attack, two loop returns and a rest. Confirm the white outline clears on release and fits below low E at phone size.

| Pass | Backing | Guide | Listener check |
| --- | --- | --- | --- |
| Reference | Original band | Off | Hear the recorded groove once. |
| Guided | Band without bass | On | Hear one clear bass line in sync with the tab. |
| Your turn | Band without bass | Off | The player supplies the part. Check the mix for residual bass. |

**Check the muted export.** Look for **Your turn** and a **Play** prompt on low E. The white playhead remains visible. The sounding ring and active tab outline should be absent. Compare with the [guided pass](export-play-along.md#check-the-guide-and-picture).

[Save a separate render chart and export](export-play-along.md#export-each-song) for each practice pass. The offline command renders the full recording at source speed. Browser speed and loop settings do not create a slower movie. For a slower cut, prepare matching pitch-preserved audio and retime all events and durations together. Recheck the anchors.

Pair each MP4 with its own JSON. Record take ID, instrument, chart revision, actual speed, original bass level, guide level, first beat, first attack, last release and who adds the count-in. Keep one count-in. Verify the final picture and embedded mix together. Use external video hosting and check remaining GitHub Pages capacity before adding lesson assets.

## Planned tools

Track [stem controls](https://github.com/CambridgeMonorail/TwangLab/issues/60) and [manual editing](https://github.com/CambridgeMonorail/TwangLab/issues/145). Record time to the first playable loop and corrections needed. Use that baseline to assess [stem transcription](https://github.com/CambridgeMonorail/TwangLab/issues/77) and [batch export](https://github.com/CambridgeMonorail/TwangLab/issues/70).
