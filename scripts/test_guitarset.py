import json
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

import guitarset
from score_chords import evaluate


class GuitarSetTest(unittest.TestCase):
    def test_uses_instructed_changes_and_rejects_gaps_or_truncation(self):
        rows = [
            {"time": 0, "duration": 2, "value": "F#:hdim7"},
            {"time": 2, "duration": 1, "value": "B:7"},
        ]
        jams = {
            "file_metadata": {"duration": 3},
            "annotations": [
                {"namespace": "chord", "annotation_metadata": {"data_source": ""}, "data": rows},
                {"namespace": "chord", "annotation_metadata": {"data_source": "transcription"}, "data": []},
            ],
        }
        self.assertEqual(guitarset.chord_sheet(jams)["chords"], [
            {"time": 0, "name": "F#m7b5"}, {"time": 2, "name": "B7"},
        ])
        for start in (1.9, 2.1):
            rows[1]["time"] = start
            with self.assertRaises(ValueError):
                guitarset.chord_sheet(jams)
        rows.pop()
        with self.assertRaises(ValueError):
            guitarset.chord_sheet(jams)

    def test_rejects_wrong_archive_before_extraction(self):
        with self.assertRaisesRegex(ValueError, "Unexpected GuitarSet archive"):
            guitarset.verified_archive(guitarset.REFERENCE, guitarset.MIC_MD5)

    def test_balanced_recordings_and_saved_predictions(self):
        cases = guitarset.references()
        saved = json.loads(guitarset.BASELINE.read_text())
        self.assertEqual(cases.keys(), saved.keys())
        self.assertEqual(len(cases), 30)
        for style in ("BN", "Funk", "Jazz", "Rock", "SS"):
            players = sorted(key[:2] for key in cases if key[3:].startswith(style))
            self.assertEqual(players, [f"{i:02}" for i in range(6)])
        self.assertNotIn("04_BN3-154-E_comp", cases)
        self.assertNotIn("04_Jazz1-200-B_comp", cases)
        for key, chart in saved.items():
            with self.subTest(key=key):
                self.assertTrue(chart["chords"])
                self.assertGreater(chart["seconds"], 0)
                scores = evaluate(key, chart, cases)
                self.assertLessEqual(scores["label"], scores["root"])
                self.assertTrue(all(0 <= value <= 1 for value in scores.values()))

    def test_saved_bass_corrections_preserve_a_performed_inversion(self):
        saved = json.loads(guitarset.BASELINE.read_text())
        events = {e["time"]: e["name"] for e in saved["01_SS1-68-E_comp"]["chords"]}
        for time in (5.271, 21.177, 35.294):
            self.assertEqual(events[time], "E")
        self.assertIn({"time": 10.728, "name": "C#maj7/G#"}, saved["04_Funk3-112-C#_comp"]["chords"])

    def test_sparse_strums_leave_rest_between_attacks(self):
        saved = json.loads(guitarset.BASELINE.read_text())
        events = saved["05_Funk3-98-A_comp"]["chords"]
        self.assertEqual([(e["time"], e["name"]) for e in events if 4.876 <= e["time"] < 13.444], [
            (4.876, "N.C."), (6.711, "F#m7"), (7.314, "N.C."), (11.006, "D"), (11.61, "N.C."),
        ])

    def test_check_uses_separate_baseline_and_requires_every_take(self):
        batch = json.loads(guitarset.BASELINE.read_text())
        with TemporaryDirectory() as directory:
            path = Path(directory) / "candidate.json"

            def check():
                path.write_text(json.dumps(batch))
                return subprocess.run(
                    [sys.executable, "-B", str(Path(__file__).with_name("score_chords.py")),
                     "--guitarset", "--check", str(path)],
                    capture_output=True, text=True,
                )

            result = check()
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("Mean per recording", result.stdout)
            batch["00_Rock1-130-A_comp"]["chords"] = []
            self.assertEqual(check().returncode, 1)
            batch.pop("00_Rock1-130-A_comp")
            self.assertEqual(check().returncode, 2)
