# From a practice loop to a video lesson

[Watch on YouTube](https://youtu.be/cd_BXeCAonA) · [Try the demo](quick-start.md#try-the-demo) · [Watch the first free lesson](https://cambridgemonorail.github.io/TwangLab/lessons/start-here/index.html) · [All guides](README.md)

## Text alternative

The 40-second walkthrough has on-screen instructions, English closed captions and a plucked guitar sound. There is no speech.

| Time | What happens |
| --- | --- |
| 0:00 | In **Setup**, choose **Play demo**. The app supplies the recording and tab for *Four changes*. |
| 0:03 | A minor rings out, then C. The current chord appears on the left, with the next chord on the right. Gold squares mark target notes. |
| 0:08 | D minor changes to E minor. The tab scrolls from right to left. Play the indicated fret when its number reaches the white line. Zero means an open string. |
| 0:13 | The sound pauses. Keep **Loop** on and choose **75%** under **Speed**. The two markers span the full ten seconds. |
| 0:16 | Listen to the slower E minor bar. At about 0:19 the loop returns to A minor. Practise that change as the tab starts again. |
| 0:24 | The music stops. Exit the demo. In Setup choose your own **Song File** and a matching **Chord Data** file containing a [written study](navigator-song-study.md). The demo alone cannot export a lesson. |
| 0:28 | In Playback choose **Play song study**, expand **Offline video export** and choose **Save render chart**. Run [pnpm export:play-along with the audio and saved JSON](export-play-along.md#export-each-song). |
| 0:32 | The exported lesson plays at full speed. Above the scrolling tab, the cue changes from “Start on A” to “Land on C”. The final caption points to [One Note, Two Chords](https://cambridgemonorail.github.io/TwangLab/lessons/start-here/index.html). |

## Production and storage

The walkthrough uses the app’s [synthesised demo](../apps/chord-overlay-maker/src/app/utils/practiceDemo.ts) and its generated practice line. For the export example we converted that line into a timed study, added four cues and muted the extra guide because the demo audio already includes the notes. We captured the controls and scrolling tab in Chromium and used the actual offline render for the closing shot. No private recordings or third-party tracks were used.

The captioned H.264/AAC MP4 is 1,257,204 bytes. Git contains the [224,310-byte thumbnail](screenshots/walkthrough.png) and documentation. The video and intermediate files stay outside Git. This change adds **zero bytes to GitHub Pages**.
