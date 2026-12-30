> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Navigator practice](navigator.md)

# TwangLab · Play the phrase

Paste everything below the divider into a new session in this checkout.

---

Work from the root of the TwangLab checkout. Implement, test and document **a recordable Musical Navigator play-along**. The goal is a small, enjoyable guitar lesson that also makes a compelling short video promoting TwangLab. A guitarist watching the recording should know what to listen for, when to play and where the phrase lands. Start with a short plan and carry it through to a working feature.

## Start from the actual app

Read AGENTS.md, inspect git status and recent commits. Preserve all existing uncommitted and untracked work. Read the Navigator and tutorial sections of README.md, docs/roadmap.md, docs/navigator-incremental-roadmap.md and docs/navigator-target-note-brief.md. Older planning sections predate features already in the app. Keep production recognition, the GX10, benchmarks and model research untouched. No commits, pushes, deployment or publishing. Keep all recordings, audio, video and generated media outside the repository.

Inspect PlaybackView, PracticeFretboard, PracticeNavigator, VideoContainer, the overlay layout, practiceNavigator.ts, navigatorGuide.ts, beatLoop and the existing tests. PlaybackView currently disables PracticeFretboard while presenting. The song-library Playwright suite explicitly expects Navigator to disappear in the original tutorial view. Preserve that default and add an intentional way to enter with the running exercise. Reuse the live media clock, tab, guide and loop-wrap logic.

## Teach a phrase the guitarist can play with you

**Revised direction.** Keep the upcoming tab and optional audible guide available on every repetition. A beginner should be able to play along from the first pass without memorising a call, improvising an answer or working anything out by ear. Leave existing call and response available separately for advanced practice. Never automatically remove support or change the lick while someone is learning it.

- Start from Playback with a compatible chart. Find Am7 → E7 → Am or Am7 from real chord events, with room to sustain the final note. Use the fifth-position A minor pentatonic box. Restore the player's previous practice choices on exit. Avoid hard-coded chart indices, names and absolute times. Leave normal Navigator available on incompatible charts.
- Teach a small family of related, repeatable licks. Start with a picked phrase. Let the player choose a rhythmic variation, then a slide and an optional bend. Repeat the selected version until deliberately changed. Keep a straightforward picked alternative. Keep setup outside the take.
- Example in standard tuning, string names from the player's perspective. Over Am7 pick A (D string 7), C and D (G string 5 and 7), then E (B string 5). That outlines A–C–E with a passing D. Over E7 try E (G 9), G♯ (B 9), B (high e 7), resolving down to A (high e 5) on Am7. Use the preceding rest to prepare the move up to fret 9. Follow with G–E–C–A from the pentatonic box if there is room. G natural is pentatonic. B and G♯ come from the E major triad. Show these relationships with concise target labels a player can read in time.
- Give the lick a groove. For example, play A on 1, C on 2, D on the “and” of 2, hold E from 3 and breathe on 4. Reuse the contour with a rest on 1, an offbeat entrance and a longer held note. Keep the landing stable. Represent durations and silence explicitly in the phrase, tab and guide. Check against the backing at 75% and full speed.
- Teach actual guitar technique with conventional tab. Slide C into D on the G string (5/7), picking once. For an optional whole-step bend play D up to E on that string (7b9), holding fret 7 and matching the pitch of fret 9. Give the bend room. Explain each symbol briefly before playing. Show the movement and destination ahead of time. Make the guide travel to the correct pitch in one voice without a second attack. Never show a bend target as a second fretted note. Verify string, fret, interval and timing.
- Keep other exercises usable in the presentation layout. Defer scoring, lesson libraries, an in-app recorder, video export and analysis work.

## Make it worth recording

Configure the exercise in Playback. Enter a clean 16:9 tutorial view for an **external screen recorder**. No mouse work should be needed during the take. Show a brief exercise name, the selected variation, scrolling six-string tab, the chord change and the target early enough to play it. Keep the backing and guide in sync with the visual cue. Use restrained TwangLab identification so a shared clip tells viewers which app they are seeing. Preserve title visibility preferences. Hide workspace chrome, settings, buttons and editing tools. Prioritise readable notes and uncluttered motion over fitting every overlay.

Keep the ordinary chord-only tutorial view, Space, arrow-key seeking and Escape working. Entering or leaving should preserve the media element, current position, speed and practice choices. Avoid doubled guide notes, stale audio, unexpected variation changes or losing the timed landing across pause, seek, loop wrap and re-entry. Respect mute and volume choices and make a muted guide obvious before recording. Make setup operable by keyboard and technique cues understandable without colour.

## Verify the experience

1. Use the integrated browser first. The local MP4 was in Downloads as `Minor Blues Backing Track  in A minor _ 12 Bar Blues_720p.mp4`. Import `docs/fixtures/a-minor-blues-first-chorus.json`. The known loop is approximately 28.793–36.035 seconds, E7 starts at 31.208 and Am7 at 33.599. Keep the arrival inside the loop. The fixture has no beat grid. Verify a deterministic, musical fallback and also test a chart with beats. Use a local generated backing outside the repo if needed.
2. Add focused generator and playback tests, including transposed timing, missing change, repeated loops, continuous guided repeats, rests, durations, single-attack slides and bends with correct pitch, and preservation of the original tutorial default. Verify framing at 1280×720 and 1920×1080, then check a smaller 16:9 preview. Verify a normal non-lesson exercise and returning to Playback.
3. Where available, use an external recorder to capture just the exercise frame with system audio for 25–40 seconds covering several uninterrupted repeats of a guided lick. Reopen the clip and check legibility, smooth scrolling, sound, articulation, rests and guide continuity and perceptual sync at the landing and wrap. The earlier capture was choppy. Keep the sample local and private. Use original or cleared audio for any promotional deliverable. Do not publish. If capture or listening is unavailable, perform the remaining checks and report exactly what was verified.
4. Use Node 24 and the project's pnpm version. Run focused Vitest and Playwright checks, then `pnpm validate` and `git diff --check`. Update the README, relevant Help, Navigator roadmap and verification notes. Finish with how to start the lesson and record it, the musical and visual checks, any sample location and remaining limitations.
