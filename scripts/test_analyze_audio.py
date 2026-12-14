import unittest

from analyze_audio import overlay_chart


class OverlayChartTest(unittest.TestCase):
    def test_imports_key_estimate_and_derives_bpm_from_beat_intervals(self):
        chart = overlay_chart({
            "schema_version": 12,
            "source": {"duration": 6},
            "segments": [{"start_time": 0, "end_time": 6, "chord": "A#:min"}],
            "global_key": {"label": "A#:min", "source": "estimated"},
            "beats": [0, 0.511, 1.184, 1.857, 2.530, 2.530, "invalid", 3.204],
        }, "Bluesman")
        self.assertEqual(chart["metadata"], {"songName": "Bluesman", "key": "Bbm", "bpm": 89})

    def test_omits_unavailable_metadata(self):
        chart = overlay_chart({
            "schema_version": 12,
            "source": {"duration": 10},
            "segments": [],
            "global_key": {"label": "unknown"},
            "beats": [0, 2, 4, 6],
        }, "Unknown key")
        self.assertEqual(chart["metadata"], {"songName": "Unknown key"})

    def test_preserves_inversions_and_clears_timeline_gaps(self):
        chart = overlay_chart({
            "schema_version": 12,
            "source": {"duration": 6},
            "segments": [
                {"start_time": 0.5, "end_time": 2, "chord": "D:min",
                 "bass": "F", "inversion": "1st"},
                {"start_time": 3, "end_time": 4, "chord": "A#:maj"},
                {"start_time": 4, "end_time": 6, "chord": "N"},
            ],
        }, "Backing track")
        self.assertEqual(chart["chords"], [
            {"name": "N.C.", "time": 0},
            {"name": "Dm/F", "time": 0.5},
            {"name": "N.C.", "time": 2},
            {"name": "Bb", "time": 3},
            {"name": "N.C.", "time": 4},
        ])

    def test_rejects_overlapping_segments(self):
        with self.assertRaisesRegex(ValueError, "overlapping segment"):
            overlay_chart({
                "schema_version": 12,
                "source": {"duration": 4},
                "segments": [
                    {"start_time": 0, "end_time": 3, "chord": "D:min"},
                    {"start_time": 2, "end_time": 4, "chord": "A#:maj"},
                ],
            }, "Backing track")


if __name__ == "__main__":
    unittest.main()
