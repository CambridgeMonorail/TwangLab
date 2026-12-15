"""Major/minor decisions under controlled pitch, context and timing."""

import io
import unittest
from collections import Counter

from analyze_audio import confirmed_quality, third_candidate
from test_sevenths import frame


def segment(label, alternative):
    return {"start_time": 0, "end_time": 2, "chord": label,
            "candidates": [label, "N", alternative]}


def decision(audio, source="E:min7", target="E:7", following=None):
    return confirmed_quality(io.BytesIO(audio), segment(source, target), following, Counter())


class ThirdTest(unittest.TestCase):
    def test_swaps_only_the_third_in_every_key(self):
        for pitch, root in enumerate("C C# D Eb E F F# G Ab A Bb B".split()):
            for quality, other, interval in [
                ("maj", "min", 4), ("min", "maj", 3), ("7", "min7", 4), ("min7", "7", 3),
            ]:
                actual = root + ":" + quality
                opposite = root + ":" + other
                with self.subTest(chord=actual):
                    notes = [0, interval, 7]
                    if quality.endswith("7"):
                        notes.append(10)
                    audio = frame([(48 + pitch + offset, 1) for offset in notes]) * 4
                    self.assertEqual(decision(audio, opposite, actual), actual)
                    self.assertIsNone(decision(audio, actual, opposite))

    def test_rejects_different_root_extensions_inversions_and_short_segments(self):
        for other in ["D:7", "E:maj", "E:maj7", "E:sus4"]:
            self.assertIsNone(third_candidate(segment("E:min7", other)))
        for change in [{"inversion": "1st"}, {"end_time": 1}, {"candidates": None}]:
            self.assertIsNone(third_candidate(dict(segment("E:min7", "E:7"), **change)))

    def test_ambiguous_or_absent_thirds_preserve_the_model(self):
        for notes in [[52, 59, 62], [52, 55, 56, 59, 62], [52, 55, 59, 62, 68]]:
            self.assertIsNone(decision(frame([(n, 1) for n in notes]) * 4))

    def test_doubled_attack_requires_a_contiguous_minor_resolution(self):
        base = [(52, 1), (59, 1), (62, 1)]
        attack = frame(base + [(56, 0.2), (68, 0.2)])
        passing = frame(base + [(55, 0.4)])
        audio = attack * 2 + passing * 2
        resolution = {"start_time": 2, "chord": "A:min7"}
        self.assertEqual(decision(audio, following=resolution), "E:7")
        for following in [None, dict(resolution, start_time=3), dict(resolution, chord="D:min7")]:
            self.assertIsNone(decision(audio, following=following))
        single = frame(base + [(56, 0.2)])
        self.assertIsNone(decision(single * 4, following=resolution))
