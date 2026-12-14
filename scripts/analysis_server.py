"""Loopback-only chord analysis jobs for the local web app."""

import argparse
import json
import os
import subprocess
import threading
from time import monotonic
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import unquote, urlsplit
from uuid import uuid4

from analyze_audio import overlay_chart

MAX_BYTES = 128 * 1024 * 1024
API = "/api/chord-analysis"
MEDIA_FORMATS = {".mp3", ".wav", ".flac", ".ogg", ".mp4"}
JOB_TIMEOUT = 600


class AnalysisServer(ThreadingHTTPServer):
    def __init__(self, port, chordotomy, ffmpeg="ffmpeg"):
        super().__init__(("127.0.0.1", port), AnalysisHandler)
        self.chordotomy = chordotomy
        self.ffmpeg = ffmpeg
        self.jobs = {}
        self.lock = threading.Lock()
        self.slot = threading.BoundedSemaphore()

    def analyze(self, job_id, directory, media, title):
        deadline = monotonic() + JOB_TIMEOUT
        extracting = media.suffix == ".mp4"
        try:
            with directory:
                audio = media
                if extracting:
                    audio = media.with_name("audio.wav")
                    subprocess.run(
                        [self.ffmpeg, "-nostdin", "-hide_banner", "-loglevel", "error",
                         "-protocol_whitelist", "file,pipe", "-f", "mov", "-copyts",
                         "-start_at_zero", "-i", str(media), "-map", "0:a:0",
                         "-af", "aresample=async=1:first_pts=0",
                         "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le", str(audio)],
                        check=True,
                        timeout=90,
                    )
                    extracting = False
                    with self.lock:
                        self.jobs[job_id] = {"status": "analysing"}

                timeline = media.with_name("timeline.json")
                subprocess.run(
                    [self.chordotomy, "analyze", str(audio), "--engine", "model",
                     "--output", str(timeline)],
                    check=True,
                    timeout=max(1, deadline - monotonic()),
                )
                analysis = json.loads(timeline.read_text(encoding="utf-8"))
                chart = overlay_chart(analysis, title)
            result = {"status": "complete", "chart": chart, "beats": analysis.get("beats", [])}
        except subprocess.TimeoutExpired:
            result = {"status": "failed", "error": "Analysis timed out. Try a shorter recording."}
        except (OSError, ValueError, KeyError, TypeError, AttributeError, subprocess.CalledProcessError) as error:
            print(f"Analysis {job_id} failed: {error}", flush=True)
            message = (
                "Could not extract audio from this MP4. Check that it has an audio track and FFmpeg is installed."
                if extracting else "Chord recognition failed. Check the recording and GX10 logs."
            )
            result = {"status": "failed", "error": message}
        finally:
            with self.lock:
                self.jobs[job_id] = result
            self.slot.release()


class AnalysisHandler(BaseHTTPRequestHandler):
    def setup(self):
        super().setup()
        self.connection.settimeout(45)

    def reply(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path.startswith(API + "/"):
            job_id = path.removeprefix(API + "/")
            with self.server.lock:
                job = self.server.jobs.get(job_id)
            if job is not None:
                self.reply(200, job)
                return
        self.reply(404, {"error": "Analysis job not found."})

    def do_POST(self):
        if urlsplit(self.path).path != API:
            self.reply(404, {"error": "Endpoint not found."})
            return
        filename = unquote(self.headers.get("X-Audio-Filename", ""))
        suffix = Path(filename).suffix.lower()
        if suffix not in MEDIA_FORMATS:
            self.reply(415, {"error": "Select an MP4, MP3, WAV, FLAC or OGG file."})
            return
        try:
            size = int(self.headers["Content-Length"])
        except (TypeError, ValueError):
            self.reply(411, {"error": "The media upload needs a file size."})
            return
        if not 0 < size <= MAX_BYTES:
            self.reply(413, {"error": "Select a non-empty media file up to 128 MiB."})
            return
        if not self.server.slot.acquire(blocking=False):
            self.reply(409, {"error": "The workstation is already analysing a recording. Try again shortly."})
            return

        directory = None
        try:
            directory = TemporaryDirectory(prefix="chord-analysis-")
            media = Path(directory.name) / ("recording" + suffix)
            with media.open("wb") as output:
                while size:
                    chunk = self.rfile.read(min(size, 1024 * 1024))
                    if not chunk:
                        raise EOFError("Incomplete media upload")
                    output.write(chunk)
                    size -= len(chunk)
        except (OSError, EOFError):
            if directory is not None:
                directory.cleanup()
            self.server.slot.release()
            self.reply(400, {"error": "The media upload did not complete."})
            return

        job_id = uuid4().hex
        with self.server.lock:
            if len(self.server.jobs) >= 16:
                self.server.jobs.pop(next(iter(self.server.jobs)))
            self.server.jobs[job_id] = {"status": "extracting" if suffix == ".mp4" else "analysing"}
        threading.Thread(
            target=self.server.analyze,
            args=(job_id, directory, media, Path(filename).stem),
            daemon=True,
        ).start()
        self.reply(202, {"id": job_id})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--chordotomy", default="chordotomy")
    parser.add_argument("--ffmpeg", default="ffmpeg")
    args = parser.parse_args()
    command = os.path.abspath(args.chordotomy) if "/" in args.chordotomy else args.chordotomy
    with AnalysisServer(args.port, command, args.ffmpeg) as server:
        print(f"Chord analysis listening on 127.0.0.1:{server.server_port}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
