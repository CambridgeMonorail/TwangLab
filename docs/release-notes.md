# TwangLab release notes

[Documentation](README.md) · [Published releases](https://github.com/CambridgeMonorail/TwangLab/releases)

## Unreleased

These highlights describe changes merged into the app or deployed separately to GitHub Pages. The first tagged prerelease is tracked in [#44](https://github.com/CambridgeMonorail/TwangLab/issues/44).

### Practice and lesson creation

- Written tab, prompts and video exports stay aligned after seeking or changing playback speed ([#39](https://github.com/CambridgeMonorail/TwangLab/issues/39)).
- Offline export checks the MP4 and matching chart and can recover from a failure while saving the pair ([#37](https://github.com/CambridgeMonorail/TwangLab/issues/37)).
- Required export and analysis checks now fail CI when skipped ([#38](https://github.com/CambridgeMonorail/TwangLab/issues/38)).

### Public lessons

- Leave Four Open links directly to the slow solo. Chapter jumps work across navigation and replay ([#27](https://github.com/CambridgeMonorail/TwangLab/issues/27), [#28](https://github.com/CambridgeMonorail/TwangLab/issues/28)).
- Lesson pages have distinct search and sharing previews, a recovery page for broken links and checks before publication ([#32](https://github.com/CambridgeMonorail/TwangLab/issues/32), [#33](https://github.com/CambridgeMonorail/TwangLab/issues/33), [#36](https://github.com/CambridgeMonorail/TwangLab/issues/36), [#40](https://github.com/CambridgeMonorail/TwangLab/issues/40)).
- Narrow screens gained larger navigation targets and responsive video in [PR #87](https://github.com/CambridgeMonorail/TwangLab/pull/87). Track physical phone checks in [#26](https://github.com/CambridgeMonorail/TwangLab/issues/26).
- The gold pick appears in the app and lesson site ([PR #94](https://github.com/CambridgeMonorail/TwangLab/pull/94), [PR #95](https://github.com/CambridgeMonorail/TwangLab/pull/95)). Native bookmark and home-screen checks are tracked in [#31](https://github.com/CambridgeMonorail/TwangLab/issues/31).

### Getting started

- Select **Play demo** in Setup to [try a ten-second loop](quick-start.md#try-the-demo) with chords and scrolling tab before loading a recording ([#113](https://github.com/CambridgeMonorail/TwangLab/issues/113)).
- The repository has a dedicated sharing card and clearer discovery information ([#34](https://github.com/CambridgeMonorail/TwangLab/issues/34), [#35](https://github.com/CambridgeMonorail/TwangLab/issues/35)).
- The [README](../README.md) explains hardware needs by task. The [guide index](README.md) leads to a first practice loop, lesson creation and developer setup ([#105](https://github.com/CambridgeMonorail/TwangLab/issues/105), [#106](https://github.com/CambridgeMonorail/TwangLab/issues/106), [#107](https://github.com/CambridgeMonorail/TwangLab/issues/107), [#108](https://github.com/CambridgeMonorail/TwangLab/issues/108), [#109](https://github.com/CambridgeMonorail/TwangLab/issues/109)).
- The old sample folder was removed. The [CSV converter](chord-conversion-notes.md) now requires input and output paths and refuses to overwrite an existing file ([PR #124](https://github.com/CambridgeMonorail/TwangLab/pull/124)).
