# Local chord analysis

[Back to documentation](README.md)

The [GX10 benchmark](model-evaluation.md#gx10-neural-comparison) used chordotomy 0.4.0 with its neural engine. The first integration runs the same engine on the machine holding the audio and exports a chart for the existing web editor.

## Setup on the GX10

With Python 3.12, create an isolated environment. The benchmark used the CPU PyTorch wheels on Linux ARM64.

```sh
mkdir -p "$HOME/.venvs"
python3 -m venv "$HOME/.venvs/chord-overlay-analysis"
"$HOME/.venvs/chord-overlay-analysis"/bin/python -m pip install --index-url https://download.pytorch.org/whl/cpu torch==2.9.1 torchaudio==2.9.1
"$HOME/.venvs/chord-overlay-analysis"/bin/python -m pip install 'chordotomy[model]==0.4.0'
```

## Analyse from the browser

Use the chord analysis listener on GX10 loopback port **8767**. If it is already running, reuse it. To start it when the port is free, run this from the project checkout on the GX10. For MP4 analysis, install FFmpeg on the workstation or pass its executable path with `--ffmpeg`. Redirect output to a file so requests can still be logged if the launching SSH session ends.

```sh
nohup python3 -u scripts/analysis_server.py --port 8767 \
  --chordotomy "$HOME/.venvs/chord-overlay-analysis/bin/chordotomy" \
  </dev/null >>"$HOME/chord-analysis-8767.log" 2>&1 &
```

On the Mac, forward local port **8765** to GX10 port **8767** in a separate terminal, then start the app.

```sh
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:8765:127.0.0.1:8767 gx10
```

```sh
pnpm serve
```

Open `http://localhost:4200`. The Vite development and preview servers proxy analysis requests to Mac loopback port 8765 by default. Set `CHORD_ANALYSIS_TARGET` before starting Vite to use a different local forwarding port or workstation proxy. A separately hosted build needs a same-origin reverse proxy for `/api/chord-analysis`.

To check the tunnel from the Mac, run `curl -i http://127.0.0.1:8765/api/chord-analysis/status`. With no job named `status`, the expected response is HTTP 404 with `{"error": "Analysis job not found."}`.

Select an MP4, MP3, WAV, FLAC or OGG file up to 128 MiB in Setup, then select **Analyse chords**. For MP4s, the service extracts the first audio track to temporary storage, aligns it to the video time origin, and removes the job files after processing. The original MP4 remains the playback source. Keep Setup open until the Editor opens with the result. The service handles one analysis at a time. Switching files or leaving Setup stops the browser from applying the pending result. The workstation job runs to completion or its ten-minute timeout. The workstation keeps recent job results in memory. The browser saves completed charts and their local recordings in **Song library**. Use the same browser profile and app address to reopen them. **Save Changes** stores the edited chart separately from the model output. On a rerun, **Latest analysis** shows the new predictions alongside the preserved chart. **Export JSON** creates a copy you can move between browsers.

### GX10 recovery and verification

On 14 December 2026, the original tunnel to GX10 port 8765 reproduced curl error 52 (empty HTTP reply). GX10 port 8765 belonged to an orphaned `python3 -B analysis_server.py` in a temporary benchmark checkout. Its stderr pointed to a pipe with no visible reader. Python's HTTP handler writes the access log before sending headers, so a broken stderr pipe can abort the response before any bytes reach the client. The existing listener on GX10 port 8767 writes to a file and returned the expected JSON. The Mac tunnel was switched to that listener with both GX10 processes left running.

At `http://localhost:4200` in the integrated browser, the local A-minor blues MP4 showed upload and workstation analysis progress, then opened its generated chart in Editor. In Playback, **Snap to beats** moved the test loop markers from 0:00.000–0:00.400 to 0:00.023–0:00.418. After a reload at the same address, opening the analysed entry in **Song library** restored the same chart and the original 1280×720, 13:31 MP4. The [turnaround benchmark](roadmap-2026-12.md#verified-a-minor-blues-turnaround-correction) verified that a saved chord correction and 75% practice loop survive reanalysis.

## Analyse from the command line

Run from the project root on the GX10 with an audio file available on that machine. The first run may download Beat This! model weights.

```sh
python3 scripts/analyze_audio.py recording.wav \
  --chordotomy "$HOME/.venvs/chord-overlay-analysis"/bin/chordotomy \
  --output recording.overlay.json
```

Bring the generated JSON back to the browser machine. In **Setup**, select the matching recording under **Song File** and the JSON under **Chord Data**. Open **Editor** to adjust the labels or timing, use **Save Changes** to apply edits to the loaded chart, and **Export JSON** to keep the corrected chart for future sessions. Choose a fresh output filename for any new analysis run.

The adapter exports the current chart format with chord names and start times in seconds. It carries confirmed inversions as slash chords and uses `N.C.` for intervals without a chord. The web chart format carries neither beat intervals nor model provenance. The broader analysis schema and job interface are tracked in the [roadmap](roadmap.md).

## Verified GX10 release · 15 December 2026

The listener on GX10 loopback port 8767 runs the three Python modules from
`92d5c6f` under `~/chord-analysis/releases/92d5c6f`. The model uses
`~/.venvs/chord-overlay-analysis/bin/chordotomy`. This release uses the
existing machine's Python 3.12 packages and shared model weights. See
`environment.txt` in the release directory for installed versions.
Check `~/chord-analysis-8767.log` for job failures. The process was started
with nohup and needs a manual restart after a reboot.

On the GX10, check the listener before restarting. Run the following start
command only if the port is free.

```sh
ss -ltnp | grep ':8767 '
cd "$HOME/chord-analysis/releases/92d5c6f"
nohup python3 -B -u analysis_server.py --port 8767 \
  --chordotomy "$HOME/.venvs/chord-overlay-analysis/bin/chordotomy" \
  </dev/null >>"$HOME/chord-analysis-8767.log" 2>&1 &
echo $! >live.pid
```

For rollback, first confirm that the PID in `live.pid` owns the listener
and no upload, worker or result retrieval is in progress. Stopping the
service clears in-memory results. Stop only that PID. Restart from
`~/chord-analysis/releases/70d4e19` using the previous release's
`analysis_server.py`, `analyze_audio.py` and `pitch_evidence.py`.
Use the start command above with the rollback directory. Before promotion,
the previous release successfully served a probe on a temporary port.

Release `92d5c6f` uses `pitch_evidence.py` with `analysis_server.py` and
`analyze_audio.py`. Install all three together. Eligible recordings share
one FFmpeg mono decode for sevenths, thirds, [suspended resolutions](model-evaluation.md#suspended-resolutions),
inversions, strums and boundary checks.
The note check has a 15-second budget inside the existing job deadline.
If decoding fails, the original qualities remain.

### Live regression check

With the tunnel open and a local production preview on port 4300, run
the following from the Mac checkout. Use an idle workstation because
the service has a single job slot.

```sh
CHORD_TEST_WORKSTATION=1 pnpm test:e2e workstation.spec.ts --project=chromium --workers=1 --retries=0 --trace=off
```

The test sends an invalid WAV, then a synthetic 12-second progression.
It checks for the final C, saves a correction, reruns analysis, checks the
ending again, reloads the library and starts playback. No personal recording or saved browser profile is required.
A passing run verifies job recovery and editing. Evaluate model accuracy
separately against annotated charts. A status response and a passing
Python package check alone cannot confirm that the shared neural weights
under `share/lv-chordia/cache_data` are installed.

## Evidence edits and timeout behaviour

In `scripts/analyze_audio.py`, `edit_candidates` selects checks from the original
segments and beat grid. `plan_edits` accepts a seekable mono PCM stream, so
`scripts/test_recognition_edits.py` can exercise competing rules in memory.
Quality and strum edits run first. A timing change skips both corrected
chords and chords whose predecessor was corrected. An accepted move deletes
the original start and inserts the label at the later beat.

The existing deadline is checked before decoding and between candidates.
If a check sees an expired budget, the pass discards all pending edits and
keeps any separately confirmed DSP ending. The decoder timeout has a 100 ms
minimum and the last candidate can finish after the deadline without another
clock check. These are limits of the current timeout policy.
