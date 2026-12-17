# TwangLab branding

Use **TwangLab** as one word, with a capital T and L. Use the same spelling in the app, documentation, browser title and social previews.

## Project description

Open-source guitar practice and play-along video tools, featuring automatic chord analysis, interactive fretboard navigation and guided improvisation.

## Setup header

**TwangLab**

Follow the chords. Explore the fretboard. Play your own lines.

Keep the wordmark and tagline on Setup. During playback and practice, leave the space for the recording, chords and fretboard.

## Typography

Use **Comfortaa Bold (700)** for the TwangLab wordmark, display headings, chord cards and statistics. Use the same weight for YouTube thumbnail headlines and intro titles. In the app, pair `font-display` with `font-bold`.

Use **Inter** for instructions, controls, song titles and video overlays. Use regular or medium (400–500) for body text and captions, and semibold or bold (600–700) for chord labels and emphasis.

### Self-hosted fonts

The app loads [local WOFF2 files](../apps/chord-overlay-maker/public/fonts/fonts.css) without contacting a font service. The files come from [Fontsource Comfortaa 5.2.5](https://www.npmjs.com/package/@fontsource/comfortaa/v/5.2.5) (700) and [Fontsource Inter 5.2.5](https://www.npmjs.com/package/@fontsource-variable/inter/v/5.2.5) (variable weight). The browser loads only the character sets it needs.

Both families use the SIL Open Font License 1.1. Keep the copyright notices and licences for [Comfortaa](../apps/chord-overlay-maker/public/fonts/comfortaa/OFL.txt) and [Inter](../apps/chord-overlay-maker/public/fonts/inter/OFL.txt) with the font files when distributing the app. When updating fonts, refresh the matching licence files and character ranges.

## Interface

- Keep the dark background and gold highlight for the current chord. Make the active chord clear through its position and size as well as colour.
- Use familiar guitar terms. Label actions with what they do, such as **Save changes** and **Export chart**.
- Describe the result in feedback messages. If an action fails, explain how the player can recover.
- Use UK English, including “practise” as a verb and “practice” as a noun.

The [README](../README.md) shows the current interface. The shared [styles](../libs/ui/src/styles/global.css) define colours and type.
