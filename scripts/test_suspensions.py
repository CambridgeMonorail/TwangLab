"""Controlled sus2 and sus4 resolutions, plus cases that must stay unsplit."""

import io
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from analyze_audio import analyze_recording, suspension_candidate
from pitch_evidence import RATE, suspension_resolution
from test_sevenths import frame


def chord(root, *steps):
    return frame([(root + interval, 1) for interval in (0, *steps, 7)])


class SuspensionTest(unittest.TestCase):
    def test_resolutions_in_every_key(self):
        for root in range(48, 60):
            for suspended, name in [(2, "sus2"), (5, "sus4")]:
                for third in (3, 4):
                    with self.subTest(root=root, suspension=name, third=third):
                        audio = chord(root, suspended) * 4 + chord(root, third) * 4
                        self.assertEqual(
                            suspension_resolution(io.BytesIO(audio), 0, 4, root % 12, third, [1, 2, 3]),
                            (name, 2),
                        )

    def test_continuous_tones_when_a_frame_straddles_the_change(self):
        for root in range(48, 60):
            for suspended, name in [(2, "sus2"), (5, "sus4")]:
                with self.subTest(root=root, suspension=name):
                    audio = b"".join(
                        frame([(root, 1), (root + step, 1), (root + 7, 1)], 2 * RATE)
                        for step in (suspended, 4)
                    )
                    result = suspension_resolution(io.BytesIO(audio), 0, 3.994, root % 12, 4, [1.997])
                    self.assertEqual(result, (name, 1.997))

    def test_rejects_non_resolutions_and_ambiguous_notes(self):
        sus = chord(50, 5)
        plain = chord(50, 4)
        for case, audio in {
            "passing note": sus + plain * 7,
            "plain": plain * 8,
            "added fourth": chord(50, 4, 5) * 4 + plain * 4,
            "wrong third": sus * 4 + chord(50, 3) * 4,
            "root change": chord(55, 4) * 4 + plain * 4,
            "no resolution": sus * 8,
            "no fifth": frame([(50, 1), (55, 1)]) * 4 + plain * 4,
            "repeated change": (sus * 2 + plain * 2) * 2,
        }.items():
            with self.subTest(case=case):
                self.assertIsNone(suspension_resolution(io.BytesIO(audio), 0, 4, 2, 4, [2]))

    def test_requires_a_nearby_beat(self):
        audio = chord(50, 2) * 4 + chord(50, 4) * 4
        for beats in ([], [1.75, 2.25]):
            self.assertIsNone(suspension_resolution(io.BytesIO(audio), 0, 4, 2, 4, beats))

    def test_requires_same_root_model_alternative_and_root_position(self):
        triad = {"chord": "D:maj", "start_time": 0, "end_time": 4,
                 "candidates": ["D:maj", "D:sus4", "G:maj"]}
        for changes in [{"candidates": ["D:maj", "G:sus4"]}, {"inversion": "1st"},
                        {"candidates": None}, {"chord": "D:7", "candidates": ["D:7", "D:sus4"]}]:
            self.assertIsNone(suspension_candidate(dict(triad, **changes)))

    def test_splits_only_the_merged_segment_and_uses_the_heard_suspension(self):
        model = {
            "schema_version": 12, "source": {"duration": 6}, "beats": [1, 2, 2.99, 4, 5],
            "segments": [
                {"start_time": 0, "end_time": 1, "chord": "G:maj"},
                {"start_time": 1, "end_time": 5, "chord": "D:maj", "candidates": ["D:maj", "D:sus4"]},
                {"start_time": 5, "end_time": 6, "chord": "A:min7"},
            ],
        }

        def run(command, **kwargs):
            output = Path(command[-1])
            if command[0] == "model-cli":
                output.write_text(json.dumps(model))
            else:
                output.write_bytes(chord(55, 4) * 2 + chord(50, 2) * 4 + chord(50, 4) * 4)

        with TemporaryDirectory() as directory, patch("analyze_audio.subprocess.run", side_effect=run):
            chart, beats = analyze_recording("song.wav", "Test", "model-cli", Path(directory))
        self.assertEqual(beats, model["beats"])
        self.assertEqual(chart["chords"], [
            {"time": 0, "name": "G"}, {"time": 1, "name": "Dsus2"},
            {"time": 2.99, "name": "D"}, {"time": 5, "name": "Am7"},
        ])
