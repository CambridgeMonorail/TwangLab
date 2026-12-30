> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Issue workflow](../AGENTS.md#github-issue-workflow)

# Codex prompt for the TwangLab design review

Paste the text below into a fresh Codex session opened in the chord-overlay-maker workspace.

---

Pause feature development and improve the TwangLab interface using [Impeccable](https://impeccable.style/docs/). Read AGENTS.md, README.md and docs/roadmap.md. Review the current working tree and preserve work already in progress.

Check whether Codex can load `$impeccable`. If it is missing, use the official Impeccable setup instructions to install the skill for Codex, preferably scoped to this project. Verify that the skill is available before reviewing pages. Use its `critique` and `audit` workflows in that order. They come with the same skill.

1. Start the existing app and use the integrated browser. Inventory every user-facing page and shared surface. Start with **Setup**, **Playback**, **Chords**, **Editor**, and **Help**. Include the song library, dialogs, and relevant empty, loaded, loading, and error states. Use saved benchmark songs or the local recordings already available. Keep all source and derived audio and video outside the repository.
2. On each page, run **critique** for hierarchy, clarity, task flow, visual consistency, and the information a musician needs while practising. Then run **audit** for accessibility, keyboard navigation, focus, contrast, responsive layout, readability, and rendering or interaction problems. Check desktop and narrow widths, including with a saved song open.
3. Record findings by page in a single Markdown report under `docs/`. Include severity, what you observed, how to reproduce it, and the proposed fix. Call out shared issues so they can be fixed together. Record any states you could not verify.
4. Implement the highest-impact fixes first. Cover all pages, including those where the review concludes that no changes are needed. Preserve the identity of the app and its existing workflows. Keep this pass focused on design quality, usability, accessibility, and defects found in the review. YouTube playback and other new features stay deferred.
5. Revisit every changed page in the integrated browser. Verify that GX10 analysis, local MP3 and MP4 playback, chart import and editing, the chord overlay, saved songs, 75% playback, and beat-aligned loops still work where affected. Run the existing tests and production build. Update the review report and roadmap with what changed, what was verified, and what remains. Update the README if the user-facing workflow changes.

Finish with links to the review report and roadmap, the main improvements, and any remaining findings.
