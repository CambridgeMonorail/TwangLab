# Repository guidance

- Keep audio and video files out of source control. This includes source recordings, benchmark fixtures, excerpts, converted audio, stems, and generated media. Keep these files in local storage outside the repository and never force-add ignored media.
- Keep benchmark notes, timestamp annotations, and derived chord JSON in the repository when they help reproduce or review results.

## GitHub issue workflow

Use this workflow when asked to work on a TwangLab issue or pick up the next backlog item. Leave the board unchanged during planning, reviews and unrelated work.

1. **Choose one issue.** Follow the user's choice first. Otherwise open [Up next](https://github.com/orgs/CambridgeMonorail/projects/1/views/2) and take the first unblocked Ready issue. Read its acceptance criteria and linked prerequisites. Check for an existing assignee, active branch or PR to avoid duplicating another thread's work. If Ready is empty, use [By milestone](https://github.com/orgs/CambridgeMonorail/projects/1/views/3) to find unblocked work in the earliest open milestone, favouring higher value and then lower effort.
2. **Mark work started.** Before editing, move the issue card on the [TwangLab Backlog board](https://github.com/orgs/CambridgeMonorail/projects/1/views/1) to **In progress** and verify the change. If the GitHub tools lack Projects access, use the integrated browser. Creating a branch or assigning yourself does not trigger this transition.
3. **Keep the change focused.** Use a dedicated branch such as `codex/26-mobile-lesson-video`. Preserve unrelated work. Check the result against the issue's acceptance criteria and record tests and any remaining gaps in the PR.
4. **Link the PR.** When opening a PR against `main`, put `Closes #26` on its own line in the PR description, replacing 26 with the actual GitHub issue number, not the TL backlog ID. Use a separate closing line for each issue fully resolved. Use `Refs #26` for partial work that should remain open. Verify closing links in the issue's Development section. A plain reference does not trigger the linked PR workflow.
5. **Check the handoff.** With status sync enabled, a linked draft PR keeps the issue **In progress** and a linked PR ready for review moves it to **In review**. Verify the card and report the issue and PR links. Let merge into `main` close the issue and move it to **Done**. Do not drag it to Done early because sync can close the issue. If handling the merge, confirm both the issue closure and board status afterwards.

## Lesson music

- For a written Navigator lesson, follow the [song study field guide](docs/navigator-song-study.md). Keep reviewed authored lesson charts separate from generated output. Keep MIDI, downloaded render charts, exported MP4s and matching generated JSON outside the repository.

- Treat every lesson as a learning opportunity. Always document useful discoveries before wrapping up, including failed attempts, what changed, evidence from playing or testing and outstanding questions. Update the song notes in `docs/<song-slug>.md`, link them from [the production guide](docs/play-along-production.md#learn-from-every-lesson) and carry reusable advice into that guide or the [offline export instructions](docs/export-play-along.md).

- For a new song, Navigator study, guide sync issue or video handoff, start with the [play-along production guide](docs/play-along-production.md). [Leave Four Open](docs/leave-four-open.md) is the worked example with a reference loop, tested settings and export checks.
- When a lesson needs polished music, consider Suno. Prepare a MIDI reference outside the repository, a song structure sheet with sections, bars, chords and any lyrics, and a separate Suno style prompt.
- Prefer original lyrics about the skill the guitarist is learning. Leave space in the arrangement for the player's guitar and the optional guide.
- For YouTube tutorials, build an original song around a specific fretboard skill using the Suno kit and TwangLab's synchronised play-along tools. Teach how to navigate between positions and hear chord changes in the music.
- Give the full lesson an introduction, guided practice at useful tempos, musical development and an outro. Short excerpts can promote the full lesson. Check the finished song's actual timing before aligning the chart.
