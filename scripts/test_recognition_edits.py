"""Cross-rule precedence and the shared evidence budget."""

import io
import json
import subprocess
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from analyze_audio import analyze_recording, edit_candidates, plan_edits
from test_boundaries import rest, strum


def mixed_audio(bass, seventh):
    # A repeated E/B dyad delays the B attack by a beat. Either a low E
    # before it or sustained A after it supplies a competing correction.
    previous = strum(40, duration=2) if bass else rest(2)
    attack = rest(0.15) + strum(52, 59) + rest(0.2) + strum(59, 63, 66)
    tail = strum(69, duration=1.35) if seventh else rest(1.35)
    gap = rest(1) + strum(52, 56, 59, duration=0.5) + rest(1.5)
    return previous + attack + tail + gap + rest(3)


class RecognitionEditsTest(unittest.TestCase):
    def setUp(self):
        self.now = 100
        self.decodes = []
        self.model = {
            "schema_version": 12, "source": {"duration": 10},
            "global_key": {"label": "E:maj"}, "beats": [i / 2 for i in range(20)],
            "segments": [
                {"start_time": 0, "end_time": 2, "chord": "E:maj", "bass": "B", "inversion": "second"},
                {"start_time": 2, "end_time": 4, "chord": "B:maj", "candidates": ["B:maj", "B:7"]},
                {"start_time": 4, "end_time": 7, "chord": "N"},
                {"start_time": 7, "end_time": 8, "chord": "B:7"},
                {"start_time": 8, "end_time": 10, "chord": "N", "candidates": ["N", "E:maj"]},
            ],
        }

    def analyze(self, deadline=None, failure=None, audio=b""):
        dsp = {"schema_version": 12, "segments": [
            {"start_time": 7, "end_time": 8.5, "chord": "B:7"},
            {"start_time": 8.5, "end_time": 10, "chord": "E:maj"},
        ]}

        def run(command, *, check, timeout):
            output = Path(command[-1])
            if command[0] == "ffmpeg":
                self.decodes.append((command[command.index("-ac") + 1], timeout))
                if failure:
                    raise failure
                output.write_bytes(audio)
            else:
                engine = command[command.index("--engine") + 1]
                output.write_text(json.dumps({"model": self.model, "dsp": dsp}[engine]))

        with TemporaryDirectory() as stage, patch("analyze_audio.subprocess.run", side_effect=run), \
                patch("analyze_audio.monotonic", side_effect=lambda: self.now):
            chart, beats = analyze_recording("song.wav", "Song", "cli", Path(stage), deadline)
        self.assertEqual(beats, self.model["beats"])
        self.assertEqual(chart["metadata"], {"songName": "Song", "key": "E", "bpm": 120})
        return [(event["time"], event["name"]) for event in chart["chords"]]

    def test_either_adjacent_correction_blocks_an_otherwise_confirmed_move(self):
        segments, beats = self.model["segments"], self.model["beats"]
        proposals, transitions = edit_candidates(segments, beats)
        for bass, seventh, expected in [
            (True, False, {0: "E"}),
            (False, True, {2: "B7"}),
            (False, False, {2: None, 2.5: "B"}),
        ]:
            with self.subTest(bass=bass, seventh=seventh):
                pcm = io.BytesIO(mixed_audio(bass, seventh))
                edits = plan_edits(pcm, segments, beats, proposals, transitions, float("inf"))
                self.assertEqual(edits, {**expected, 5: "E", 5.5: "N.C."})

    def test_one_mono_decode_for_quality_strum_and_move_candidates(self):
        events = self.analyze(audio=mixed_audio(False, False))
        self.assertEqual(events, [
            (0, "E/B"), (2.5, "B"), (4, "N.C."), (5, "E"), (5.5, "N.C."), (7, "B7"), (8.5, "E"),
        ])
        self.assertEqual(self.decodes, [("1", 15)])

    def test_no_decode_after_expiry_or_without_candidates(self):
        self.analyze(deadline=self.now)
        self.model["segments"] = [{"start_time": 0, "end_time": 10, "chord": "E:maj"}]
        self.analyze()
        self.assertEqual(self.decodes, [])

    def test_decoder_failure_keeps_confirmed_ending(self):
        with self.assertLogs(level="WARNING"):
            events = self.analyze(deadline=104, failure=subprocess.CalledProcessError(1, "ffmpeg"))
        self.assertEqual(self.decodes, [("1", 4)])
        self.assertEqual(events, [(0, "E/B"), (2, "B"), (4, "N.C."), (7, "B7"), (8.5, "E")])

    def test_expiry_after_first_correction_discards_it_but_keeps_ending(self):
        def confirm(*args):
            self.now = 115
            return True

        with patch("analyze_audio.confirmed_low_root", side_effect=confirm) as first, \
                patch("analyze_audio.sustained") as second:
            events = self.analyze(deadline=700)
        first.assert_called_once()
        second.assert_not_called()
        self.assertEqual(events, [(0, "E/B"), (2, "B"), (4, "N.C."), (7, "B7"), (8.5, "E")])

    def test_adjacent_sevenths_count_as_one_occurrence(self):
        for middle, repeated in [("B:7", False), ("E:maj", True)]:
            self.model["segments"][2:] = [
                {"start_time": 4, "end_time": 6, "chord": "B:7"},
                {"start_time": 6, "end_time": 8, "chord": middle},
                {"start_time": 8, "end_time": 10, "chord": "B:7"},
            ]
            with self.subTest(middle=middle), patch("analyze_audio.confirmed_low_root", return_value=False), \
                    patch("analyze_audio.sustained", return_value=True) as sustained:
                self.analyze()
                self.assertEqual(sustained.call_args.args[-1], repeated)
