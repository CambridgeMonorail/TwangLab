# Local configuration

[Documentation](README.md) · [First loop](quick-start.md) · [Commands](development.md#available-scripts)

Playback, chart editing and Navigator work with the defaults. Run commands from the repository root. Set environment variables in the shell that starts the command and restart the server after changing them.

## App and analysis

| Setting | Default | When to change it |
| --- | --- | --- |
| Development address | `localhost:4200` | Use `pnpm serve --port 4201` if the port is busy. Each address has its own browser library. |
| Vite preview | `localhost:4300` | The browser suite expects this port. Use the development server for practice. |
| `CHORD_ANALYSIS_TARGET` | `http://127.0.0.1:8765` | Vite forwards `/api/chord-analysis` here during development and preview. Choose a trusted service because analysis sends your recording there. |
| `VITE_DEBUG_OVERLAY` | Off | Set to `1` for chord drawing logs in the development browser console. |

For example, if your [analysis tunnel](local-analysis.md) listens on local port 8766, start Vite like this in a POSIX shell.

```sh
CHORD_ANALYSIS_TARGET=http://127.0.0.1:8766 pnpm serve
```

A static build needs a separate same-origin proxy for analysis. The [Vite settings](../apps/chord-overlay-maker/vite.config.ts) apply to the local servers. Keep credentials out of browser-visible variables.

## Browser tests

| Variable | Default | Effect |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:4300` | Changes the Playwright navigation target. The [test runner](../apps/chord-overlay-maker-e2e/playwright.config.ts) still checks the local preview server. |
| `CHORD_TEST_MEDIA`, `CHORD_TEST_CHART` | Unset | Supply both absolute paths for the [optional recording check](testing.md#check-a-local-recording). Keep recordings outside the checkout. |

For video output settings, see the [offline export guide](export-play-along.md).
