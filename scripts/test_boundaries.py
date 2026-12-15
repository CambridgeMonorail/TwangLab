"""Tests for local one-beat corrections without shifting a recording's grid."""

import io
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from analyze_audio import analyze_recording, fifth_transition
from pitch_evidence import RATE, delayed_fifth_attack
from test_sevenths import frame


def strum(*notes, duration=0.15):
    return frame([(note, 1) for note in notes], round(duration * RATE))


def rest(seconds):
    return bytes(2 * round(seconds * RATE))


class BoundaryTest(unittest.TestCase):
    def setUp(self):
        self.old = {"chord": "C:maj", "bass": "G", "inversion": "second",
                    "start_time": 0, "end_time": 1.2}
        self.new = {"chord": "G:maj", "bass": "G", "inversion": "root",
                    "start_time": 1.2, "end_time": 3}
        self.beats = [0, 0.6, 1.2, 1.8, 2.4, 3]

    def test_requires_adjacent_triads_with_shared_bass_and_room_to_move(self):
        self.assertEqual(fifth_transition(self.old, self.new, self.beats), (1.8, 0, 4))
        for old, new, beats in [
            ({"inversion": "root"}, {}, self.beats),
            ({"end_time": 1.1}, {}, self.beats),
            ({"bass": "E"}, {"chord": "E:maj"}, self.beats),
            ({}, {"chord": "G:7"}, self.beats),
            ({}, {"end_time": 2}, self.beats),
            ({}, {"inversion": "first", "bass": "B"}, self.beats),
            ({}, {}, [0, 0.6, 1.8, 2.4]),
            ({}, {}, [1.2, 1.5, 1.8]),
        ]:
            self.assertIsNone(fifth_transition(dict(self.old, **old), dict(self.new, **new), beats))

    def test_late_d_attack_with_an_inverted_target_is_ineligible(self):
        previous = {"chord": "C#:min", "bass": "G#", "inversion": "second", "end_time": 30}
        current = {"chord": "D:maj", "bass": "A", "inversion": "second",
                   "start_time": 30, "end_time": 31.811}
        self.assertIsNone(fifth_transition(previous, current, [30, 30.627, 31.231]))

    def test_repeated_dyad_then_major_or_minor_attack_in_all_keys(self):
        for root in range(48, 60):
            for third in (3, 4):
                with self.subTest(root=root, third=third):
                    audio = (rest(0.15) + strum(root, root + 7) + rest(0.3)
                             + strum(root + 7, root + 7 + third, root + 14) + rest(0.25))
                    self.assertTrue(delayed_fifth_attack(io.BytesIO(audio), 0, 0.6, root % 12, third))

    def test_preserves_anticipations_sustains_rests_and_incomplete_chords(self):
        old = strum(60, 67)
        new = strum(67, 71, 74)
        repeat = rest(0.15) + old
        for name, audio in {
            "anticipated eighth": repeat + new + rest(0.15) + new,
            "anticipated sixteenth": repeat + rest(0.15) + new + new,
            "on time": new + rest(0.45) + new,
            "sustain": strum(60, 67, duration=0.6) + new,
            "gap": rest(0.6) + new,
            "same dyad": repeat + rest(0.3) + old,
            "no third": repeat + rest(0.3) + strum(67, 74),
            "wrong third": repeat + rest(0.3) + strum(67, 70, 74),
        }.items():
            with self.subTest(case=name):
                self.assertFalse(delayed_fifth_attack(io.BytesIO(audio + rest(0.3)), 0, 0.6, 0, 4))

    def test_moves_one_event_without_duplication_or_mutating_the_grid(self):
        model = {"schema_version": 12, "source": {"duration": 3}, "beats": self.beats,
                 "segments": [self.old, self.new]}
        audio = rest(1.35) + strum(60, 67) + rest(0.3) + strum(67, 71, 74) + rest(1.05)

        def run(command, **kwargs):
            if command[0] == "ffmpeg":
                Path(command[-1]).write_bytes(audio)
            else:
                Path(command[-1]).write_text(json.dumps(model))

        with TemporaryDirectory() as directory, patch("analyze_audio.subprocess.run", side_effect=run):
            chart, beats = analyze_recording("song.wav", "Test", "model", Path(directory))
            audio = audio[:RATE * 2]
            with self.assertLogs(level="WARNING"):
                fallback, _ = analyze_recording("song.wav", "Test", "model", Path(directory))
        self.assertEqual(fallback["chords"], [{"time": 0, "name": "C/G"}, {"time": 1.2, "name": "G"}])
        self.assertEqual(beats, self.beats)
        self.assertEqual(chart["chords"], [{"time": 0, "name": "C/G"}, {"time": 1.8, "name": "G"}])
