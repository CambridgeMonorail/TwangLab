"""Known chord schedules and deterministic PCM for the GX10 benchmark."""

import hashlib
import json
import math
import struct
import subprocess
import wave
from itertools import cycle, islice
from pathlib import Path

from analyze_audio import NATURAL_PITCHES

FIXTURES = Path(__file__).resolve().parents[1] / "docs" / "fixtures"
DM_SHA256 = "b4943d386e77291514e304f917afe2951475561c82aded1716399b617f490c2f"
BLUES_SHA256 = "675ed833385ae556e9a1450279ea18f55a7d3b950f404afdae7b5a620a309120"
RATE = 16000
INTERVALS = {
    "": (0, 4, 7), "m": (0, 3, 7), "7": (0, 4, 7, 10),
    "m7": (0, 3, 7, 10), "maj7": (0, 4, 7, 11), "sus2": (0, 2, 7), "sus4": (0, 5, 7),
}

# Seconds per chord, articulation, sounding chords in order.
SYNTHETIC = {
    "cadence-c": (3, "original", "C F G C"),
    "rest-c": (3, "original", "C F G N.C."),
    "rock-d": (2, "pulse", "D A Bm G D"),
    "pop-eb": (2, "sustain", "Eb Bb Cm Ab Eb"),
    "blues-a": (2, "pulse", "A7 D7 A7 E7 D7 A7"),
    "jazz-f": (3, "sustain", "Gm7 C7 Fmaj7 Fmaj7"),
    "minor-e": (2, "fade", "Em Am B7 Em"),
    "suspension-g": (2, "sustain", "G C Dsus4 D G"),
}


def events(labels, step, offset=0):
    return [{"name": name, "time": round(offset + step * i, 6)}
            for i, name in enumerate(labels)]


def references():
    cases = {}
    for key, (step, _, progression) in SYNTHETIC.items():
        labels = progression.split()
        cases[key] = (0, step * len(labels), events(labels, step))
    cases["dm-excerpt"] = (0.12, 45, events(islice(cycle(("Dm", "Bb", "F", "Am")), 11), 4.36, 0.12))
    blues = json.loads((FIXTURES / "a-minor-blues-first-chorus.json").read_text())
    cases["am-blues"] = (4.807, 33.599, blues["chords"])
    return cases


def render(key, path):
    step, style, progression = SYNTHETIC[key]
    labels = progression.split()
    count = RATE * step
    with wave.open(str(path), "wb") as audio:
        audio.setparams((1, 2, RATE, 0, "NONE", ""))
        for index, label in enumerate(labels):
            if label == "N.C.":
                audio.writeframes(bytes(count * 2))
                continue
            if style == "original":
                # Reproduce the previously missed final C, including tuning.
                root = {"C": 261.63, "F": 349.23, "G": 392}[label]
                frequencies = [root * ratio for ratio in (1, 1.26, 1.5)]
            else:
                pitch = NATURAL_PITCHES[label[0]]
                suffix = label[1:]
                if suffix.startswith("b"):
                    pitch -= 1
                    suffix = suffix[1:]
                frequencies = [440 * 2 ** ((pitch + interval - 21) / 12)
                               for interval in INTERVALS[suffix]]
            samples = bytearray(2 * count)
            for i in range(count):
                gain = 7000
                if style == "pulse":
                    gain *= 1 - 0.8 * (i % (RATE // 2)) / (RATE // 2)
                if style == "fade" and index == len(labels) - 1:
                    gain *= 1 - i / count
                value = sum(math.sin(i * math.tau * freq / RATE) for freq in frequencies)
                struct.pack_into("<h", samples, 2 * i, int(gain * value))
            audio.writeframes(samples)


def verify_source(path, expected):
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    if digest.hexdigest() != expected:
        raise ValueError(f"Unexpected benchmark source: {path.name}")


def extract_blues(source, target):
    # Keep the original video origin and enough context after the first chorus.
    subprocess.run([
        "ffmpeg", "-nostdin", "-loglevel", "error", "-copyts", "-start_at_zero",
        "-i", str(source.resolve()), "-map", "0:a:0", "-af", "aresample=async=1:first_pts=0",
        "-t", "45", "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le", str(target),
    ], check=True, timeout=90)
