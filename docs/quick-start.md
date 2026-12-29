# Your first loop in five minutes

[Documentation](README.md) · [Watch a lesson without installing](https://cambridgemonorail.github.io/TwangLab/lessons/start-here/index.html)

Bring a short recording you can play in your browser. An MP3 or WAV with a clear chord change works well. You can start with just the recording. Leave **Analyse chords** alone for this exercise.

## Start the local app

Allow extra time for the first dependency download. You need Git, Node.js 24 and [the pinned version of pnpm](development.md#before-installing). If you already have the repository, start in its root and skip the first two lines.

```sh
git clone https://github.com/CambridgeMonorail/TwangLab.git
cd TwangLab
pnpm install --frozen-lockfile
pnpm serve
```

Leave the terminal running and open the address Vite prints, usually [localhost:4200](http://localhost:4200). You should see **Setup** with a **Song File** chooser. If the address differs, use the printed one. Bookmark it so you can find the same [song library](practice.md#reopen-a-saved-song) later.

If the terminal warns that no cached ProjectGraph is available, stop the server with Ctrl+C, run `pnpm exec nx show projects` once and restart `pnpm serve`.

![Setup with the recording chooser on the left, optional chord chart upload on the right and empty Song library below](screenshots/launch.png)

## Repeat one change

1. Choose your recording under **Song File**. Leave **Chord Data** empty, select **Open playback** and press play.
2. Pause just before the change and select **Set A**. Play a few more seconds, pause and select **Set B**.
3. Turn on **Loop**, set **Speed** to 75% and play. Listen for the player returning to A when it reaches B. Try playing the change twice without stopping.
4. Turn off **Loop** to continue the song. Wait for the save confirmation before closing the tab. Press Ctrl+C in the terminal to stop the server. Next time, run `pnpm serve` from the same directory.

If you see no chords, that’s expected for a recording alone. [Import a matching chart](charts.md#import-a-chord-chart) to see the changes, then [try Navigator](navigator.md#practise-with-navigator). To make a video, follow the [lesson guide](recording.md).
