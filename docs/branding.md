# TwangLab branding

[Back to documentation](README.md)

Use **TwangLab** as one word, with a capital T and L. Use the same spelling in the app, documentation, browser title and social previews.

## Project description

Open-source guitar practice and play-along video tools, featuring automatic chord analysis, interactive fretboard navigation and guided improvisation.

## Setup header

**TwangLab**

Follow the chords. Explore the fretboard. Play your own lines.

Keep the wordmark and tagline on Setup. During playback and practice, leave the space for the recording, chords and fretboard.

## Interface

- Use the existing Pump display face for the wordmark and Inter for instructions and controls.
- Keep the dark background and gold highlight for the current chord. Make the active chord clear through its position and size as well as colour.
- Use familiar guitar terms. Label actions with what they do, such as **Save changes** and **Export chart**.
- Describe the result in feedback messages. If an action fails, explain how the player can recover.
- Use UK English, including “practise” as a verb and “practice” as a noun.

The [README](../README.md) shows the current interface. The shared [styles](../libs/ui/src/styles/global.css) define colours and type.

## GitHub repository card

The [repository preview](repository-card.png) introduces the software. Its
fretboard shows A minor pentatonic at frets 5–8 with the roots in gold.
Lesson links use their own cards from the `gh-pages` branch.

Edit [the card template](repository-card.html) and render from the repository
root with Chromium installed for Playwright.

```sh
pnpm exec playwright screenshot --browser chromium --viewport-size "1280,640" "file://$PWD/docs/repository-card.html" docs/repository-card.png
```

Check the pick, copy and note labels at half size. Upload the PNG under
**Settings → General → Social preview**. Committing the file alone does
not update GitHub’s preview. Check the public repository’s `og:image` and
`twitter:image` without posting a link.
