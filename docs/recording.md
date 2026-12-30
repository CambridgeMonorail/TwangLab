# Make a play-along video

[Documentation](README.md) · [Back to TwangLab](../README.md)

## Create a Navigator lesson

Start with a move the player can hear. In [Leave Four Open](leave-four-open.md#first-lesson), the same E moves from B string fret 5 to G string fret 9, putting the major third of E7 within reach.

1. **Choose the backing.** Leave the lead part open for the player. Follow the [production guide](play-along-production.md) to prepare the music and check the beat grid and chord changes against the finished take.
2. **Write the line.** Copy the [two-bar JSON example](navigator-song-study.md#try-two-bars) or adapt the [full study](fixtures/leave-four-open.json). Mark the triad landings with `target: true`, join them with pentatonic notes and give the player time to shift. Write a short cue for each move. Navigator derives the map and chord hints.
3. **Play it through.** Load the recording and chart in **Setup**. Choose **Playback → Play song study → Jump to**. Loop the hardest change at 75% and 100%. Listen with the guide on and off. Check that the prompt changes when the hand comes back down.
4. **Make a tablet copy.** [Export the full MP4](export-play-along.md#export-each-song) and open the MP4 full-screen in landscape. The video includes the mix and always shows the full fretboard layout. Keep the [generated files](navigator-song-study.md#which-json-should-i-keep) outside the repository.

## Record a play-along

The [play-along production guide](play-along-production.md) covers writing a lesson, preparing a backing mix, checking sync and handing off the performance for editing. [Leave Four Open](leave-four-open.md) is the worked example.

For a written song study, choose **Playback → Play song study → Offline video export → Save render chart**. Follow the [offline export guide](export-play-along.md) to make a 1080p30 MP4 and matching chart for TwangLabStudio. The local command uses the saved guide level.

```sh
pnpm export:play-along --audio "/path/to/backing.wav" --chart "/path/to/song-study.json" --preview
```

For live capture in **Playback**, set **Show song title** and choose **Present Navigator** from the lesson or any visible Navigator exercise. Check the guide and backing levels before starting. For chords alone choose **Open tutorial recording view**. Use your own screen recorder to capture just the 16:9 view with tab or system audio. Use original or cleared music for a shared clip. Press Space to play or pause, the left or right arrow to seek one second, and Esc to return to Playback.

In **Present Navigator**, read the current chord on the left and the next chord on the right. On the five-fret map, gold marks the current triad and blue shows pentatonic connections. The white ring follows the played note. A gold outline previews the next attack when it is a target in view. The scrolling tab marks the specific targets chosen for the line. Narrow live views keep the chord notes and tab and omit the map.

Try [Leave Four Open](leave-four-open.md) at 0:57.870. Watch E move from the B string to the G string as its role changes from the fifth of Am7 to the root of E7. On a second pass, listen for G♯ and B outside A minor pentatonic.
