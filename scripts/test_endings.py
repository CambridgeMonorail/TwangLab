"""Regression data derived from the synthetic C–F–G–C workstation check."""

import json
import subprocess
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from analyze_audio import analyze_recording


class EndingTest(unittest.TestCase):
    def setUp(self):
        self.model = {
            "schema_version": 12, "source": {"duration": 12},
            "beats": [5.991, 8.22, 8.986, 9.752, 10.519, 11.262, 11.981],
            "segments": [
                {"start_time": 5.991, "end_time": 8.22, "chord": "G:maj"},
                {"start_time": 8.22, "end_time": 12, "chord": "N",
                 "candidates": ["N", "C:maj", "A:min"]},
            ],
        }
        self.dsp = {
            "schema_version": 12,
            "segments": [
                {"start_time": 6.014, "end_time": 9.033, "chord": "G:maj"},
                {"start_time": 9.033, "end_time": 12, "chord": "C:maj"},
            ],
        }

    def analyze(self, engines=("model", "dsp"), deadline=None):
        calls = []

        def run(command, *, check, timeout):
            engine = command[command.index("--engine") + 1]
            calls.append(engine)
            if engine == "dsp":
                self.assertTrue(0 < timeout <= 30)
                if self.dsp is None:
                    raise subprocess.TimeoutExpired("dsp", timeout)
            Path(command[-1]).write_text(json.dumps(self.model if engine == "model" else self.dsp))

        with TemporaryDirectory() as stage, patch("analyze_audio.subprocess.run", side_effect=run):
            chart, beats = analyze_recording("input.wav", "Test", "chordotomy", Path(stage), deadline)
        self.assertEqual(calls, list(engines))
        self.assertEqual(beats, self.model["beats"])
        return chart["chords"]

    def test_uses_model_grid_only_for_confirmed_transition(self):
        self.assertEqual(self.analyze()[-2:], [
            {"name": "G", "time": 5.991}, {"name": "C", "time": 8.986},
        ])

    def test_other_keys_and_qualities(self):
        self.model["segments"][-1]["candidates"][1] = "D:min"
        self.dsp["segments"][-1]["chord"] = "D:min"
        self.assertEqual(self.analyze()[-1], {"name": "Dm", "time": 8.986})

    def test_silence_disagreement_and_off_grid_start_keep_original(self):
        for label, start in [("N", 9.033), ("A:min", 9.033), ("C:maj", 9.3), ("C:maj", 10.519)]:
            with self.subTest(label=label, start=start):
                self.dsp["segments"][0]["end_time"] = start
                self.dsp["segments"][1].update(chord=label, start_time=start)
                self.assertEqual(self.analyze()[-1], {"name": "N.C.", "time": 8.22})

    def test_disagreement_on_preceding_chord_keeps_original(self):
        self.dsp["segments"][0]["chord"] = "F:maj"
        self.assertEqual(self.analyze()[-1]["name"], "N.C.")

    def test_skip_second_pass_when_unnecessary_or_out_of_time(self):
        self.assertEqual(self.analyze(("model",), deadline=0)[-1]["name"], "N.C.")
        self.model["segments"][-1]["candidates"][1] = "G:maj"
        self.assertEqual(self.analyze(("model",))[-1]["name"], "N.C.")
        self.model["segments"][-1]["chord"] = "A:min"
        self.assertEqual(self.analyze(("model",))[-1]["name"], "Am")

    def test_optional_failure_does_not_discard_analysis(self):
        for self.dsp in (None, {}, {"segments": []}):
            with self.assertLogs(level="WARNING"):
                self.assertEqual(self.analyze()[-1]["name"], "N.C.")
