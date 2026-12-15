"""Controlled bass notes for the optional inversion check."""

import io
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from analyze_audio import analyze_recording, fifth_inversion_root
from check_guitarset_inversions import performed_fifths
from pitch_evidence import root_below_fifth
from test_sevenths import frame


class InversionTest(unittest.TestCase):
    def test_replay_selects_plain_fifths_and_handles_enharmonic_roots(self):
        layer = {"namespace": "chord", "data": [
            {"time": 0, "duration": 2, "value": "Gb:maj7/5"},
            {"time": 2, "duration": 2, "value": "Gb:maj7/3"},
            {"time": 4, "duration": 2, "value": "Gb:9(*1)/5"},
            {"time": 6, "duration": 1, "value": "Gb:maj/5"},
        ]}
        segments = list(performed_fifths({"annotations": [{"namespace": "chord"}, layer]}))
        self.assertEqual(len(segments), 1)
        self.assertEqual(segments[0]["bass"], "C#")
        self.assertEqual(fifth_inversion_root(segments[0]), 6)

    def test_root_position_and_quieter_lower_fifths_in_every_key(self):
        for midi in range(40, 52):
            chord = [(midi, 1), (midi + 7, 1), (midi + 16, 1)]
            with self.subTest(root=midi):
                self.assertTrue(root_below_fifth(io.BytesIO(frame(chord) * 4), 0, 2, midi % 12))
                for distance in (5, 17):
                    inversion = frame(chord + [(midi - distance, 0.15)])
                    self.assertFalse(root_below_fifth(io.BytesIO(inversion * 4), 0, 2, midi % 12))

    def test_weak_fundamental_needs_octave_support_and_still_respects_a_lower_fifth(self):
        notes = [(40, 0.08), (47, 1)]
        for extra, expected in [
            ([], False),
            ([(52, 1)], True),
            ([(52, 1), (35, 0.04)], False),
        ]:
            with self.subTest(extra=extra):
                audio = frame(notes + extra) * 4
                self.assertEqual(root_below_fifth(io.BytesIO(audio), 0, 2, 4), expected)

    def test_unclear_and_changing_bass_keep_the_model_inversion(self):
        root = frame([(40, 1), (47, 1)])
        silent = bytes(len(root))
        for audio in (
            silent * 6,
            frame([(47, 1), (52, 1)]) * 6,
            root * 3 + silent * 3,
            root * 5 + frame([(35, 1), (40, 1)]),
            frame([(40, 1), (41, 1)]) * 6,
        ):
            self.assertFalse(root_below_fifth(io.BytesIO(audio), 0, 3, 4))

    def test_only_considers_long_perfect_fifth_inversions(self):
        segment = {"chord": "E:min7", "inversion": "2nd", "bass": "B", "start_time": 0, "end_time": 2}
        self.assertEqual(fifth_inversion_root(segment), 4)
        for changes in ({"bass": "G"}, {"bass": "D"}, {"chord": "A:min", "bass": "E"}, {"inversion": "root"},
                        {"chord": "E:dim"}, {"end_time": 1.49}, {"bass": None}):
            self.assertIsNone(fifth_inversion_root(dict(segment, **changes)))

    def test_corrects_only_the_supported_segment_preserving_quality_and_timing(self):
        segment = {"chord": "E:min7", "bass": "B", "inversion": "2nd"}
        model = {
            "schema_version": 12, "source": {"duration": 4}, "beats": [1, 2, 3],
            "segments": [dict(segment, start_time=0, end_time=2),
                         dict(segment, start_time=2, end_time=4)],
        }
        notes = [(40, 1), (47, 1), (55, 1), (62, 1)]
        with TemporaryDirectory() as directory:
            stage = Path(directory)

            def run(command, **kwargs):
                if command[0] == "ffmpeg":
                    (stage / "notes.pcm").write_bytes(frame(notes) * 4 + frame(notes + [(35, 1)]) * 4)
                else:
                    (stage / "model.json").write_text(json.dumps(model))

            with patch("analyze_audio.subprocess.run", side_effect=run):
                chart, beats = analyze_recording(Path("audio.wav"), "Test", "model", stage)
        self.assertEqual(chart["chords"], [{"name": "Em7", "time": 0}, {"name": "Em7/B", "time": 2}])
        self.assertEqual(beats, model["beats"])
