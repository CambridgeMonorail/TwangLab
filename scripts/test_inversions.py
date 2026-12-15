"""Controlled bass notes for the optional inversion check."""

import io
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from analyze_audio import analyze_recording, edit_candidates, inversion_candidate, quality_events
from check_guitarset_inversions import performed_inversions
from pitch_evidence import confirmed_low_root
from test_sevenths import frame


class InversionTest(unittest.TestCase):
    def test_replay_selects_supported_inversions_and_handles_enharmonic_roots(self):
        layer = {"namespace": "chord", "data": [
            {"time": 0, "duration": 2, "value": "Gb:maj7/5"},
            {"time": 2, "duration": 2, "value": "Gb:maj7/3"},
            {"time": 4, "duration": 2, "value": "Gb:9(*1)/5"},
            {"time": 6, "duration": 1, "value": "Gb:maj/5"},
            {"time": 7, "duration": 2, "value": "F:maj/3"},
            {"time": 9, "duration": 2, "value": "G:min/b3"},
        ]}
        segments = list(performed_inversions({"annotations": [{"namespace": "chord"}, layer]}))
        self.assertEqual([inversion_candidate(s) for s in segments], [(6, 7), (5, 4), (7, 3)])
        self.assertEqual(segments[0]["bass"], "C#")

    def test_root_position_and_quieter_lower_fifths_in_every_key(self):
        for midi in range(40, 52):
            chord = [(midi, 1), (midi + 7, 1), (midi + 16, 1)]
            with self.subTest(root=midi):
                self.assertTrue(confirmed_low_root(io.BytesIO(frame(chord) * 4), 0, 2, midi % 12, 7))
                for distance in (5, 17):
                    inversion = frame(chord + [(midi - distance, 0.15)])
                    self.assertFalse(confirmed_low_root(io.BytesIO(inversion * 4), 0, 2, midi % 12, 7))

    def test_weak_fundamental_needs_octave_support_and_still_respects_a_lower_fifth(self):
        notes = [(40, 0.08), (47, 1)]
        for extra, expected in [
            ([], False),
            ([(52, 1)], True),
            ([(52, 1), (35, 0.04)], False),
        ]:
            with self.subTest(extra=extra):
                audio = frame(notes + extra) * 4
                self.assertEqual(confirmed_low_root(io.BytesIO(audio), 0, 2, 4, 7), expected)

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
            self.assertFalse(confirmed_low_root(io.BytesIO(audio), 0, 3, 4, 7))

    def test_seventh_chords_only_allow_long_perfect_fifth_inversions(self):
        segment = {"chord": "E:min7", "inversion": "2nd", "bass": "B", "start_time": 0, "end_time": 2}
        self.assertEqual(inversion_candidate(segment), (4, 7))
        for changes in ({"bass": "G"}, {"bass": "D"}, {"chord": "A:min", "bass": "E"}, {"inversion": "root"},
                        {"chord": "E:dim"}, {"end_time": 1.49}, {"bass": None}):
            self.assertIsNone(inversion_candidate(dict(segment, **changes)))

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

    def test_third_bass_requires_a_matching_triad(self):
        for quality, bass, step in [("maj", "A", 4), ("min", "Ab", 3)]:
            segment = {"chord": "F:" + quality, "bass": bass, "inversion": "1st",
                       "start_time": 0, "end_time": 2}
            self.assertEqual(edit_candidates([segment], []), ([0], {}))
            for change in ({"bass": "G"}, {"chord": "F:" + quality + "7"},
                           {"bass": "Ab" if step == 4 else "A"}, {"end_time": 1.49}):
                self.assertEqual(edit_candidates([dict(segment, **change)], []), ([], {}))

    def test_third_bass_needs_continuous_root_but_octave_can_decay(self):
        for quality, bass, step in [("maj", "A", 4), ("min", "Ab", 3)]:
            segment = {"chord": "F:" + quality, "bass": bass, "inversion": "1st",
                       "start_time": 0, "end_time": 2}
            notes = [(41, 0.08), (41 + step, 1)]
            attack = frame(notes + [(53, 1)])
            decay = frame(notes)
            expected = {0: "F" if step == 4 else "Fm"}
            cases = {
                "decaying octave": (attack * 3 + decay, expected),
                "unsupported": (decay * 4, {}),
                "silence": (attack * 3 + bytes(len(attack)), {}),
                "moving bass": (attack * 3 + frame([(48, 1), (53, 1)]), {}),
                "competing peak": (frame(notes + [(53, 1), (42, 0.08)]) * 4, {}),
            }
            for low in (41 + step - 12, 41 + step - 24, 36, 24):
                cases[f"brief low note {low}"] = (attack * 3 + frame(notes + [(low, 0.05)]), {})
            for case, (audio, edits) in cases.items():
                with self.subTest(quality=quality, case=case):
                    self.assertEqual(quality_events(io.BytesIO(audio), segment, None, {}, []), edits)

    def test_final_frame_allows_model_rounding_but_rejects_truncated_audio(self):
        audio = frame([(41, 1), (45, 1), (48, 1)]) * 4
        for missing in (2, 4):  # One or two whole 16-bit samples at 4 kHz.
            self.assertTrue(confirmed_low_root(io.BytesIO(audio[:-missing]), 0, 2, 5, 4))
        for missing in (1, 6):
            with self.assertRaises(EOFError):
                confirmed_low_root(io.BytesIO(audio[:-missing]), 0, 2, 5, 4)
