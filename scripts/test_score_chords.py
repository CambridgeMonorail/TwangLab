import json
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from benchmark_inputs import FIXTURES, SYNTHETIC, events, references
from score_chords import BASELINE, METRICS, boundary_f1, evaluate, regressions, score


class ChordScoreTest(unittest.TestCase):
    def test_weights_by_duration_and_separates_root_quality_and_bass(self):
        truth = events(["C", "Dm7", "G/B"], 2)
        actual = events(["Cmaj", "Dm", "G"], 2)
        result = score(truth, actual, 1, 6)
        self.assertEqual(result, dict(label=0.2, root=1, changes=1, ending=0))

    def test_enharmonic_spellings_and_repeated_labels_are_equivalent(self):
        truth = events(["Bb/Db", "Bb/Db", "Fm"], 1)
        actual = events(["A#/C#", "Fm"], 2)
        self.assertEqual(score(truth, actual, 0, 3), dict.fromkeys(METRICS, 1))

    def test_unknown_leadin_is_not_silence_and_end_is_exclusive(self):
        truth = events(["N.C.", "C", "F"], 1)
        actual = events(["C", "G"], 1, 1)
        self.assertEqual(score(truth, actual, 0, 2)["label"], 0.5)
        self.assertEqual(score(truth, [], 0, 1)["label"], 0)

    def test_boundary_matching_penalizes_extra_and_missed_changes(self):
        self.assertAlmostEqual(boundary_f1([2], [1.85, 2.1]), 2 / 3)
        self.assertAlmostEqual(boundary_f1([1, 2], [1]), 2 / 3)
        self.assertEqual(boundary_f1([1], [1.151]), 0)
        self.assertEqual(boundary_f1([], []), 1)

    def test_invalid_times_and_incomplete_references_are_rejected(self):
        for at in [0, -1, float("nan"), float("inf"), True]:
            with self.subTest(at=at), self.assertRaises(ValueError):
                score(events(["C"], 1), [{"time": 0, "name": "C"}, {"time": at, "name": "G"}], 0, 2)
        with self.assertRaises(ValueError):
            score(events(["C"], 1, 1), [], 0, 2)

    def test_one_point_is_tolerated_but_larger_drops_fail(self):
        baseline = dict.fromkeys(METRICS, 1)
        self.assertEqual(regressions(dict(baseline, root=0.99, ending=0.98), baseline), ["ending"])

    def test_saved_predictions_cover_all_cases_and_reproduce_dm_comparison(self):
        cases = references()
        baseline = json.loads(BASELINE.read_text())
        self.assertEqual(cases.keys(), baseline.keys())
        for key, chart in baseline.items():
            with self.subTest(case=key):
                self.assertTrue(chart["chords"])
                self.assertGreater(chart["seconds"], 0)
                scores = evaluate(key, chart, cases)
                self.assertLessEqual(scores["label"], scores["root"])
                self.assertTrue(all(0 <= n <= 1 for n in scores.values()))
        dsp = json.loads((FIXTURES / "dm-backing-track-dsp-preview.json").read_text())
        self.assertAlmostEqual(evaluate("dm-excerpt", dsp, cases)["label"], 0.7041, places=4)
        self.assertAlmostEqual(evaluate("dm-excerpt", baseline["dm-excerpt"], cases)["label"], 0.998, places=4)

    def test_saved_benchmark_preserves_chord_quality_improvements(self):
        saved = json.loads(BASELINE.read_text())
        cases = references()
        for key, minimum in [("jazz-f", 0.99), ("am-blues", 0.99)]:
            self.assertGreaterEqual(evaluate(key, saved[key], cases)["label"], minimum)

    def test_comparison_reports_regression_and_rejects_incomplete_runs(self):
        saved = json.loads(BASELINE.read_text())
        batch = {key: saved[key] for key in SYNTHETIC}
        with TemporaryDirectory() as directory:
            path = Path(directory) / "candidate.json"

            def check(*options):
                path.write_text(json.dumps(batch))
                return subprocess.run(
                    [sys.executable, "-B", str(Path(__file__).with_name("score_chords.py")), "--check", *options, str(path)],
                    capture_output=True, text=True,
                )

            self.assertEqual(check().returncode, 2)
            self.assertEqual(check("--synthetic-only").returncode, 0)
            batch["cadence-c"]["chords"][-1]["name"] = "N.C."
            result = check("--synthetic-only")
            self.assertEqual(result.returncode, 1)
            self.assertIn("ending", result.stdout.split("regression in")[-1])
            del batch["rest-c"]
            self.assertEqual(check("--synthetic-only").returncode, 2)
