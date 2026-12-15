"""One-beat recovery must leave actual rests and uncertain notes alone."""

import io
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from analyze_audio import analyze_recording, interior_rest, strum_events, strum_label
from test_sevenths import frame


SILENCE = frame([])
MAJOR = frame([(62, 1), (66, 1), (69, 1)])
MINOR_SEVENTH = frame([(54, 1), (61, 1), (64, 1), (69, 1)])


class StrumTest(unittest.TestCase):
    def setUp(self):
        self.gap = {"start_time": 0, "end_time": 4, "chord": "N", "candidates": ["N", "F#:min"]}
        self.beats = [i / 2 for i in range(9)]

    def test_support_requires_a_complete_unambiguous_voicing_and_model_context(self):
        self.assertEqual(strum_label([62, 66, 69], {"D:maj"}), "D")
        self.assertEqual(strum_label([62, 65, 69], {"D:min"}), "Dm")
        self.assertIsNone(strum_label([62, 66, 69], {"D:min"}))
        self.assertIsNone(strum_label([62, 69], {"D:maj"}))
        self.assertIsNone(strum_label([59, 64, 68, 75], {"E:maj"}))
        self.assertIsNone(strum_label([57, 61, 64, 66], {"F#:min"}))

    def test_keeps_silent_noisy_sparse_and_continuous_passages_unchanged(self):
        for audio in (
            SILENCE * 8, MAJOR * 8,
            SILENCE * 2 + MAJOR * 2 + SILENCE * 4,
            SILENCE * 2 + frame([(62, 1), (69, 1)]) + SILENCE * 5,
            SILENCE * 2 + frame([(62, 1)]) + SILENCE * 5,
            SILENCE * 2 + bytes(range(250)) * 16 + SILENCE * 5,
            MAJOR + SILENCE * 6 + MAJOR,
        ):
            self.assertEqual(strum_events(io.BytesIO(audio), self.gap, self.beats, {"D:maj"}), {})

    def test_rejects_incomplete_or_fast_grids_and_edge_gaps(self):
        for grid in ([], self.beats[1:], self.beats[:-1], [0, 0.25, 1, 2, 3, 4]):
            self.assertEqual(strum_events(io.BytesIO(), self.gap, grid, {"D:maj"}), {})
        chord = {"chord": "D:maj", "start_time": 4, "end_time": 6}
        self.assertFalse(interior_rest([self.gap, chord], 0))
        self.assertFalse(interior_rest([chord, self.gap], 1))

    def test_restores_only_supported_beats_and_preserves_following_chord(self):
        model = {
            "schema_version": 12, "source": {"duration": 6}, "beats": [i / 2 for i in range(12)],
            "segments": [
                {"start_time": 0, "end_time": 1, "chord": "D:maj"},
                dict(self.gap, start_time=1, end_time=5),
                {"start_time": 5, "end_time": 6, "chord": "A:maj"},
            ],
        }
        audio = MAJOR * 2 + SILENCE * 2 + MINOR_SEVENTH + SILENCE * 2 + MAJOR + SILENCE * 4

        def run(command, **kwargs):
            if command[0] == "ffmpeg":
                Path(command[-1]).write_bytes(audio)
            else:
                Path(command[-1]).write_text(json.dumps(model))

        with TemporaryDirectory() as directory, patch("analyze_audio.subprocess.run", side_effect=run):
            chart, beats = analyze_recording("test.wav", "Test", "model", Path(directory))
        self.assertEqual(beats, model["beats"])
        self.assertEqual([(e["time"], e["name"]) for e in chart["chords"]], [
            (0, "D"), (1, "N.C."), (2, "F#m7"), (2.5, "N.C."),
            (3.5, "D"), (4, "N.C."), (5, "A"),
        ])
