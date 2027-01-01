# Build a bass play-along from an existing recording

[Documentation](README.md) · [Production guide](play-along-production.md) · [Try a four-second example](bass-crossing.md)

A useful first lesson gives a bassist one job. For example, hold the groove through a chord change, then repeat it with the bass removed. Start with two bars. Expand to a full song when the player can hear the entrance and follow the return.

**What works today.** Navigator plays a written four-string part with synchronised tab, fretboard, guide and A/B looping. It exports a performance video with a matching chart. [Build a practice mix](#build-a-practice-mix) from aligned WAVs in Playback. [Align MIDI in Setup](#align-bass-midi) before choosing frets. You can also [write the part by ear](#edit-a-bass-track) directly in Playback.

## Start a separate bass lesson

In **Setup**, open the guitar recording and its song study. Select **Create bass lesson from guitar study**. The new lesson keeps the harmony, beat map, section starts, artist metadata and TwangLab gold styling. The guitar study stays open until you choose another song.

1. Supply an isolated bass WAV and a fresh band WAV or individual backing stems **including guitar and excluding bass**. Align them to the same take first. Include the count-in once in the backing. Match sample rates and frame counts. The mix must be within 50 ms of the guitar recording. **Preview bass-free mix** and listen at the beginning, middle and fade. Length alone cannot identify a take or detect bleed.
2. Open **Write bass cues**. Enter specific instructions at changes, then use **Fill blank cues** for a repeating groove. The previous guitar cues are for reference only.
3. If you have a [stem comparison](https://github.com/CambridgeMonorail/TwangLab/issues/176), open **Compare stem findings**. The local report lists flags at original source times. Add the count-in when locating them in the lesson. Resolve pitch, octave or overlap problems in the MIDI before importing a replacement.
4. Inside the lesson choose **Align bass MIDI**. [Audition the part](#align-bass-midi) against the isolated bass. Check short shifts with your hand at tempo, lock comfortable positions and choose fresh gold targets. Review playback timing separately.
5. Select **Save separate bass lesson** before switching tabs. Open the new **Bass draft** from Saved songs, then choose **Playback → Edit loaded bass track**. The browser stores the bass-free WAV and chart locally. Keep the source stems, report and MIDI separately. Cancelling discards only the unfinished form.

## Catalogue readiness

The [first catalogue audit](https://github.com/CambridgeMonorail/TwangLab/issues/173) counted six original songs across the published and scheduled guitar lessons. Count each recording once, even when several lessons use it.

| Starting point | Songs | Next step |
| --- | ---: | --- |
| Matching local bass audio and MIDI | 3 | Start a practice draft from the approved take. |
| Multiple separations of the same take | 2 | Compare the parts for bleed and missing attacks. Choose one set before mixing. |
| Parts verified in backup only | 1 | Recover the complete stem set to a new folder before mixing. |

All six had a bass recording, bass MIDI and a guitar part available locally or in backup. Two rehearsal recordings differed in length from the lesson takes. Check the beginning, middle and ending against the approved performance before reusing a chart. A timing match still needs a player to check the notes.

For the [first full-song pilot](https://github.com/CambridgeMonorail/TwangLab/issues/174), give the bassist a backing with the guitar restored, a reviewed chart and a choice of guided or independent practice. Ask where the fingering interrupts the groove, whether the count-in and loop returns feel natural and whether the band leaves room to play. Hand the approved practice materials and timing notes to TwangLab Studio for YouTube production.

### Work through one take at a time

The [rollout](https://github.com/CambridgeMonorail/TwangLab/issues/179) tracks practice readiness separately from release approval. At the [first batch](bass-batch-01.md), the six audited takes reconciled as follows.

| Practice status | Takes | Next action |
| --- | ---: | --- |
| Player accepted | 1 | Preserve the approved revision. Studio can assess release separately. |
| Waiting for a player | 2 | Check the revised second song first, then compare hand positions on the third. |
| Blocked on recovery | 1 | Restore the full stem set from backup before mixing. |
| Deferred for source selection | 2 | Compare alternate splits. Check the two MIDI versions on one take and the missing second MIDI on the other. |

Keep one private checklist per take. Record the owner, source revision, effort estimate, measured setup and repair time, mix and chart checks, player verdict, final output checks, blockers and release decision. Check both hands on fast moves. A smaller fret range can increase string skips.

Re-rank after the second player verdict. If recovery still blocks the next song, try the split with both MIDI files first. Search both repositories for an existing song task before scheduling another batch. Keep [batch export](https://github.com/CambridgeMonorail/TwangLab/issues/70) and [shared publishing](https://github.com/CambridgeMonorail/TwangLab/issues/71) separate.

No bass release is approved in this batch. After explicit approval, Studio should check the [instrument routes](https://github.com/CambridgeMonorail/TwangLab/issues/178) in both directions, original guitar bookmarks, chapters and external video playback on phone and desktop. Record current Pages bytes and remaining headroom before release. Keep recordings and videos off Pages.

## Choose the best source

Use music you own or have permission to adapt and distribute. Record the exact take, revision, permissions and available assets with the production project. Keep recordings, stems, MIDI, render charts and movies outside Git. Separate a reviewed lesson chart from source drafts and exported copies.

| What you have | First step | What to check |
| --- | --- | --- |
| Bass stem and MIDI | Solo the stem and compare the MIDI in a piano roll. | A writing reference may differ from the recorded take. Check octaves, pickups and the last release. |
| Bass stem only | [Transcribe the isolated bass](#transcribe-an-isolated-bass) and check it against the take. | Listen for ghost notes, slides and bleed. Flag uncertain notes. |
| MIDI only | Match the notes to the actual recording and check the tempo map. | Confirm a usable backing without bass exists before offering a player-only pass. |
| Full mix only | Start with a short, clearly labelled arrangement or request aligned parts. | A muted guide leaves the original recorded bass audible. |

For example, the [Leave Four Open mix notes](leave-four-open.md) list the bass separately. Start from the aligned stems. The guitar lesson removed the guitar, so copying its backing would leave the bassist competing with the recorded bass.

## Transcribe an isolated bass

1. Load the recording in Setup. In Playback, open **Bass track → Transcribe isolated bass**. If editing a part, download your revision and close the editor first.
2. Select a cleared mono or stereo PCM WAV and choose **Analyse bass WAV**. Align recording zero, count-in and fade before importing. Lengths must match within 50 ms. Equal lengths cannot detect an offset. If the recording itself is the isolated part, choose **Use recording as bass stem**.
3. Check the suggested count. Time buttons jump just before uncertain sounds on the loaded recording. Press Play and listen for repeated attacks, octave errors, slides, muted notes and long releases. Some errors will have no marker.
4. Choose **Review bass suggestions**. [Edit the part](#edit-a-bass-track) with the same position suggestions as aligned MIDI. Changing a string and fret fixes that position. Use **Preview original** to compare the initial draft. Mark gold targets yourself, then approve and save a separate revision.

Analysis runs locally in a browser worker. No GPU, upload or analysis service is needed. Use one sounding line, 8–96 kHz, up to 24 million frames and 192 MiB. The detector averages stereo channels, measures periodicity about every 10 ms and requires five stable frames. Phase cancellation, bleed, quiet notes, long slides and repeated plucks without a clear gap can cause misses or extra notes. It expects sounding MIDI 28–67 and cannot separate a full mix. Prefer aligned MIDI when it accurately follows the take.

### Technical reference check

Use the original [Bass Crossing](bass-crossing.md) exercise. Isolate its exported guide by rendering the reviewed chart over four seconds of silence at 55% guide level. Decode the exported audio to a 48 kHz stereo PCM WAV outside Git. Compare in order with the [seven written notes](fixtures/bass-crossing.json), counting unmatched attacks beyond 50 ms as misses or extras and comparing pitch and release separately.

All seven attacks matched at the displayed millisecond precision with no extra notes or octave errors. Releases were late by 10, 10, 30, 30, 10, 30 and 0 ms respectively (mean absolute error 17 ms). A scripted Chromium run took 1.70 seconds (0.028 minutes) to apply six known duration corrections. The saved revision matched all reference times and positions. Gold targets are editorial choices and were excluded. This measures automated entry overhead on a rendered guide.

The [signal tests](../apps/chord-overlay-maker/src/app/utils/bassStem.spec.ts) check two separated low E attacks, silence, a slide and an unpitched muted attack at three sample rates. The slide and muted attack require ear review. The [player comparison](https://github.com/CambridgeMonorail/TwangLab/issues/81) will measure real playing and correction time on the same take across manual, stem and available MIDI paths.

## Edit a bass track

1. Load a recording in Setup. For an existing [written study](navigator-song-study.md), load it under Chord Data too. In Playback, set A and B around a short phrase and enable Loop.
2. Choose **Build bass track**, **Edit loaded bass track** or **Or open aligned MIDI draft**. The last option suggests positions for a saved draft from the next section. Check technique warnings in Setup before editing. To set the loop without seeking, type A and B in seconds and choose **Start loop at A**.
3. Choose a string, fret (0–24), start and length in seconds. **Use playhead** copies the current position. **Add note** advances the start to the release. Increase it for a rest. Choose any note to seek, update or delete it. Each string choice is fixed. **Repeat A–B once** copies the entire phrase into an empty interval after B. Turn off Loop to hear both passes.
4. Clear **Mute guide tone** above and play at 75%. With supplied stems choose **Backing only** first. Compare an imported line with **Preview original**, then **Return to edits**. Check the last release before the loop wraps.
5. Approve the positions and **Save bass revision** to download a separate chart. Without chords the chart uses N.C. Reopen it in Setup with the same recording. Use **Play song study** and **Save render chart** for [offline export](export-play-along.md).
6. **Resume bass edits** recovers the last applied change for the same recording in this browser tab. Unsubmitted fields are temporary. Download before switching versions or closing the tab.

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

## Build a practice mix

Start with aligned WAV files you have permission to use. Bounce each from recording zero through the final fade at the intended balance. Keep any count-in on just one backing track. Use the same sample rate and frame count for all files. Equal lengths alone cannot detect a late entrance.

1. In **Setup**, choose the band without bass as the Song File. If the band is still in separate stems, choose one such as drums. Load the matching study if you have one.
2. In **Playback → Practice mix**, choose the isolated bass under **Your part**. Add any remaining band stems under **Extra backing stems**. Leave out the full mix and any duplicate parts. Choose **Prepare practice mix**. For guitar or another instrument, put that instrument in the same part slot.
3. Start a loop, slow to 75% and switch between **Demonstration** (full part), **Quieter part** (quarter amplitude) and **Backing only** (silent part). Listen through a repeat and return to 100%. The recorded part automatically mutes the guide. Choose Backing only and explicitly unmute the guide to hear the written part instead.
4. Select **Save stereo backing** before leaving Playback. The 24-bit WAV keeps the source sample rate, length, stereo balance and fade. It excludes the part and guide regardless of preview level. **Return to original** restores the Song File. The preview and file selections last only for this Playback session.

The preview combines each side of a stereo pair to mono so both parts share one playback clock. Check stereo width and phase on the saved file. A common gain reduction leaves sample headroom for the loudest combination. The displayed dB adjustment applies to the backing too. Rebalance individual stems in your audio editor. Use mono or stereo PCM WAVs at 8–96 kHz, up to 24 million frames per file, 16 files and 384 MiB total. The mixer runs locally. It cannot extract a part or remove bleed already printed into a backing stem.

**Before handoff**, compare a clear early attack, a middle change and the last release against the reference. Check opening silence, count-in, duration, fade, residual bass, clipping and whether drums still sit comfortably under the chords. Keep the approved WAV outside Git alongside the take ID, recording version, stem list, level adjustment and reviewed chart for [multi-output export](https://github.com/CambridgeMonorail/TwangLab/issues/70). Use the same WAV for the guided and player-only versions.

**Repeatable check.** The [browser test](../apps/chord-overlay-maker-e2e/src/practice-mix.spec.ts) pairs Bass Crossing with generated 400 Hz and 800 Hz backing signals and a 55 Hz part. It checks all 32,000 stereo frames against the expected backing including the fade. In a separate Chromium measurement after looping at 75%, the part RMS was 0.126, 0.032 and 0 across the three levels. Backing RMS stayed between 0.182 and 0.184. These synthetic signals test routing and timing. Listen to each real take for spill.

## If the tab skips during playback

A steady offset and a jump need different checks. Use **Tab timing** when the notes consistently arrive early or late. If the tab freezes and jumps while the music continues, keep the offset unchanged. Navigator automatically lowers the live tab resolution on high-density displays after repeated slow frames. It uses the same audio clock and leaves exported video unchanged.

If frames still stall in an embedded browser, save any edits first. Open the same TwangLab address directly in a desktop browser such as Chrome. Load the same recording and study in Setup, choose **Playback → Play song study**, then check speed, guide mute and tab timing. Browser profiles have separate local storage. For a fixed-speed play-through, use the [offline video](export-play-along.md) in a local player.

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

For the [manual editing trial](https://github.com/CambridgeMonorail/TwangLab/issues/145), start timing with the recording loaded. Record time to the first playable loop and corrections needed. Use that baseline to assess [stem transcription](https://github.com/CambridgeMonorail/TwangLab/issues/77) and [batch export](https://github.com/CambridgeMonorail/TwangLab/issues/70).
