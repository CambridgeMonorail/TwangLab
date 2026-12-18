# Repository guidance

- Keep audio and video files out of source control. This includes source recordings, benchmark fixtures, excerpts, converted audio, stems, and generated media. Keep these files in local storage outside the repository and never force-add ignored media.
- Keep benchmark notes, timestamp annotations, and derived chord JSON in the repository when they help reproduce or review results.

## Lesson music

- For a written Navigator lesson, follow the [song study field guide](docs/navigator-song-study.md). Keep reviewed authored lesson charts separate from generated output. Keep MIDI, downloaded render charts, exported MP4s and matching generated JSON outside the repository.

- Treat every lesson as a learning opportunity. Always document useful discoveries before wrapping up, including failed attempts, what changed, evidence from playing or testing and outstanding questions. Update the song notes in `docs/<song-slug>.md`, link them from [the production guide](docs/play-along-production.md#learn-from-every-lesson) and carry reusable advice into that guide or the [offline export instructions](docs/export-play-along.md).

- For a new song, Navigator study, guide sync issue or video handoff, start with the [play-along production guide](docs/play-along-production.md). [Leave Four Open](docs/leave-four-open.md) is the worked example with a reference loop, tested settings and export checks.
- When a lesson needs polished music, consider Suno. Prepare a MIDI reference outside the repository, a song structure sheet with sections, bars, chords and any lyrics, and a separate Suno style prompt.
- Prefer original lyrics about the skill the guitarist is learning. Leave space in the arrangement for the player's guitar and the optional guide.
- For YouTube tutorials, build an original song around a specific fretboard skill using the Suno kit and TwangLab's synchronised play-along tools. Teach how to navigate between positions and hear chord changes in the music.
- Give the full lesson an introduction, guided practice at useful tempos, musical development and an outro. Short excerpts can promote the full lesson. Check the finished song's actual timing before aligning the chart.
