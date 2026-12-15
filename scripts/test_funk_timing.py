import json
import unittest

from audit_funk_timing import GRIDS, attacks, audit, classify, grid_errors
from guitarset import BASELINE, references


class FunkTimingTest(unittest.TestCase):
    def test_pairing_allows_a_terminal_marker_but_rejects_missing_or_extra_beats(self):
        ticks = [0, 0.5, 1]
        self.assertEqual(grid_errors(ticks, [0, 0.5, 1, 1.49], 1.5), [0, 0, 0])
        for beats in ([0, 1], [0, 0.5, 0.5], [0, 0.5, 1, 1.1], [0, 0.5, float("nan")]):
            with self.assertRaises(ValueError):
                grid_errors(ticks, beats, 1.5)

    def test_nearby_edit_does_not_imply_the_same_root_transition(self):
        pair = (0, 7)
        self.assertEqual(classify(pair, pair), "same roots")
        self.assertEqual(classify(pair, (0, 0)), "same-root edit")
        self.assertEqual(classify(pair, (0, "N")), "rest edge")
        self.assertEqual(classify(pair, (9, 7)), "incoming only")
        self.assertEqual(classify(pair, (0, 9)), "different target")

    def test_attacks_ignore_sustains_and_collapse_octaves(self):
        rows = [{"time": 0, "duration": 2, "value": 60},
                {"time": 1, "value": 62.1}, {"time": 1.02, "value": 74}]
        self.assertEqual(attacks(rows, 1), [2])

    def test_correct_grid_with_early_chord(self):
        case = (0, 2, [{"time": 0, "name": "C"}, {"time": 1, "name": "G"}])
        chart = {"chords": [{"time": 0, "name": "C"}, {"time": 0.5, "name": "G"}]}
        grid = [0, 0.5, 1, 1.5]
        layers = [{"namespace": "beat_position", "data": [{"time": t} for t in grid]}]
        result = audit(case, chart, grid, layers)
        self.assertEqual(result["max_error_ms"], 0)
        self.assertEqual(result["misses"][0]["offset_beats"], -1)
        self.assertEqual(result["shift_f1"]["1"], 1)

    def test_saved_boundary_uses_next_beat_and_preserves_late_d_attack(self):
        charts = json.loads(BASELINE.read_text())
        grids = json.loads(GRIDS.read_text())
        key = "01_Funk1-97-C_comp"
        self.assertIn(19.18, grids[key])
        self.assertIn(19.807, grids[key])
        self.assertEqual([event["time"] for event in charts[key]["chords"] if event["name"] == "G"],
                         [19.807])
        self.assertIn({"time": 30, "name": "D/A"}, charts["05_Funk3-98-A_comp"]["chords"])

    def test_saved_grids_cover_six_takes(self):
        grids = json.loads(GRIDS.read_text())
        self.assertEqual(grids.keys(), {k for k in references() if "_Funk" in k})
        self.assertEqual(sum(len(g) - 1 for g in grids.values()), 352)
