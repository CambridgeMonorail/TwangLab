"""Seventh checks with generated mono PCM, no model or external tools required."""

import io
import json
import math
import struct
import subprocess
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from analyze_audio import analyze_recording, seventh_candidate
from pitch_evidence import FRAME, RATE, sustained


def frame(notes, length=FRAME):
    """Each note is a MIDI number and a relative amplitude."""
    tones = [(math.tau * 440 * 2 ** ((note - 69) / 12) / RATE, gain) for note, gain in notes]
    samples = [int(5000 * sum(g * math.sin(w * i) for w, g in tones)) for i in range(length)]
    return struct.pack(f"<{length}h", *samples)


class SeventhTest(unittest.TestCase):
    def setUp(self):
        self.segment = {"start_time": 0, "end_time": 3, "chord": "F:maj",
                        "candidates": ["F:maj", "F:maj7", "N"]}

    def test_considers_only_matching_root_third_and_runner_up(self):
        for chord, extension, pitch in [
            ("F:maj", "F:maj7", 4), ("Bb:maj", "Bb:7", 8), ("C#:min", "C#:min7", 11),
        ]:
            segment = dict(self.segment, chord=chord, candidates=[chord, extension])
            self.assertEqual(seventh_candidate(segment), (extension, pitch))
        for changes in [
            {"candidates": ["F:maj", "F:min7"]}, {"candidates": ["F:maj", "G:7"]},
            {"candidates": ["F:maj", "N", "F:maj7"]}, {"candidates": None},
            {"end_time": 1}, {"inversion": "1st", "bass": "A"},
        ]:
            self.assertIsNone(seventh_candidate(dict(self.segment, **changes)))

    def test_triad_controls_and_sevenths_in_all_keys(self):
        for root in range(48, 60):
            for third, seventh in [(3, 10), (4, 10), (4, 11)]:
                with self.subTest(root=root, third=third, seventh=seventh):
                    pitch = (root + seventh) % 12
                    triad = [(root, 1), (root + third, 1), (root + 7, 1)]
                    self.assertFalse(sustained(io.BytesIO(frame(triad) * 4), 0, 2, pitch, True))
                    audio = frame(triad + [(root + seventh, 1)]) * 4
                    self.assertTrue(sustained(io.BytesIO(audio), 0, 2, pitch, False))

    def test_quiet_note_needs_context_and_support_in_both_halves(self):
        triad = [(57, 1), (60, 1), (64, 1)]
        plain = frame(triad)
        low = frame(triad + [(67, 0.08)])
        high = frame(triad + [(79, 0.08)])
        notes = low + plain + high + plain * 4 + low + plain
        self.assertTrue(sustained(io.BytesIO(notes), 0, 4.5, 7, True))
        self.assertFalse(sustained(io.BytesIO(notes), 0, 4.5, 7, False))
        for audio in [low * 4 + plain * 5, plain * 8 + high, bytes(len(notes))]:
            self.assertFalse(sustained(io.BytesIO(audio), 0, 4.5, 7, True))

        with self.assertRaises(EOFError):
            sustained(io.BytesIO(low), 0, 4.5, 7, True)

    def test_output_preserves_existing_timing_and_degrades_on_decoder_failure(self):
        model = {"schema_version": 12, "source": {"duration": 3},
                 "segments": [self.segment], "beats": [0, 1, 2]}

        def run(command, **kwargs):
            output = Path(command[-1])
            if command[0] == "model-cli":
                output.write_text(json.dumps(model))
            elif command[0] == "decoder":
                output.write_bytes(frame([(53, 1), (57, 1), (60, 1), (64, 1)]) * 6)
            else:
                raise subprocess.TimeoutExpired("decoder", 1)

        with TemporaryDirectory() as directory, patch("analyze_audio.subprocess.run", side_effect=run):
            args = ("source.wav", "Test", "model-cli", Path(directory))
            chart, beats = analyze_recording(*args, ffmpeg="decoder")
            self.assertEqual(chart["chords"], [{"name": "Fmaj7", "time": 0}])
            self.assertEqual(beats, model["beats"])
            with self.assertLogs(level="WARNING"):
                original, _ = analyze_recording(*args, ffmpeg="slow")
            self.assertEqual(original["chords"], [{"name": "F", "time": 0}])
