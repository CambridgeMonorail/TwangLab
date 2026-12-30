# Repository guidance

- Keep audio and video files out of source control. This includes source recordings, benchmark fixtures, excerpts, converted audio, stems, and generated media. Keep these files in local storage outside the repository and never force-add ignored media.
- Keep benchmark notes, timestamp annotations, and derived chord JSON in the repository when they help reproduce or review results.

## GitHub issue workflow

Use this workflow when asked to work on a TwangLab issue or pick up the next backlog item. Leave the board unchanged during planning, reviews and unrelated work.

1. **Choose one issue.** Follow the user's choice first. Otherwise open [Up next](https://github.com/orgs/CambridgeMonorail/projects/1/views/2) and take the first unblocked Ready issue. Read its acceptance criteria and linked prerequisites. Check for an existing assignee, active branch or PR to avoid duplicating another thread's work. If Ready is empty, use [By milestone](https://github.com/orgs/CambridgeMonorail/projects/1/views/3) to find unblocked work in the earliest open milestone, favouring higher value and then lower effort.
2. **Mark work started.** Before editing, move the issue card on the [TwangLab Backlog board](https://github.com/orgs/CambridgeMonorail/projects/1/views/1) to **In progress** and verify the change. If the GitHub tools lack Projects access, use the integrated browser. Creating a branch or assigning yourself does not trigger this transition.
3. **Keep the change focused.** Use a dedicated branch such as `codex/26-mobile-lesson-video`. Preserve unrelated work. Check the result against the issue's acceptance criteria and record tests and any remaining gaps in the PR.
4. **Choose the publishing branch.** Start application and repository changes from `main` and target `main`. The public lesson site lives on `gh-pages`. Start site fixes from that branch and target `gh-pages`. Use a separate checkout if another thread is working in this one.
5. **Link the PR.** Put `Closes #26` on its own line in the PR description for each fully resolved issue. Replace 26 with the GitHub issue number. For partial work use `Refs #26` on a separate line and describe what remains. Never use both for one issue. On `main`, verify closing links in Development. GitHub ignores plain references for status changes.
6. **Check the handoff.** On `main`, native GitHub linking handles drafts, review and closure. For same-repository PRs targeting `gh-pages`, check the **Pages issue status** workflow in `.github/workflows/lesson-status.yml` on `gh-pages`. It uses the standard pull request event and runs `scripts/pages_issue_status.py` from `main`. It reads the standalone lines, moves drafts to **In progress** and ready PRs to **In review**. After merge, `Closes` sets **Done** and closes the issue. A Pages `Refs` issue stays open and returns to **In progress** when no other review remains. Fork PRs need manual tracking.
7. **Verify the result.** Check the board and report both links. Never drag an issue to Done early because sync can close it. When handling a merge, verify closure and **Done** for completed work, and check the live deployment for Pages changes. Record outstanding checks for partial work.

## Lesson music

- For a written Navigator lesson, follow the [song study field guide](docs/navigator-song-study.md). Keep reviewed authored lesson charts separate from generated output. Keep MIDI, downloaded render charts, exported MP4s and matching generated JSON outside the repository.

- Treat every lesson as a learning opportunity. Always document useful discoveries before wrapping up, including failed attempts, what changed, evidence from playing or testing and outstanding questions. Update the song notes in `docs/<song-slug>.md`, link them from [the production guide](docs/play-along-production.md#learn-from-every-lesson) and carry reusable advice into that guide or the [offline export instructions](docs/export-play-along.md).

- For a new song, Navigator study, guide sync issue or video handoff, start with the [play-along production guide](docs/play-along-production.md). [Leave Four Open](docs/leave-four-open.md) is the worked example with a reference loop, tested settings and export checks.
- When a lesson needs polished music, consider Suno. Prepare a MIDI reference outside the repository, a song structure sheet with sections, bars, chords and any lyrics, and a separate Suno style prompt.
- Prefer original lyrics about the skill the guitarist is learning. Leave space in the arrangement for the player's guitar and the optional guide.
- For YouTube tutorials, build an original song around a specific fretboard skill using the Suno kit and TwangLab's synchronised play-along tools. Teach how to navigate between positions and hear chord changes in the music.
- Give the full lesson an introduction, guided practice at useful tempos, musical development and an outro. Short excerpts can promote the full lesson. Check the finished song's actual timing before aligning the chart.
