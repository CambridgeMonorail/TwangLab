import unittest
from collections import Counter

from audit_guitarset import audit_case, compare, note_spans
from score_chords import normalize


class GuitarSetAuditTest(unittest.TestCase):
    def test_unisons_overlap_without_double_counting_or_early_release(self):
        notes = [{"namespace": "note_midi", "data": [
            {"time": 0, "duration": 2, "value": 40.1},
            {"time": 1, "duration": 2, "value": 39.9},
        ]}]
        self.assertEqual(list(note_spans(notes, 0.5, 4)), [
            (0.5, {40}), (1, {40}), (1, {40}), (1, set()),
        ])

    def test_bass_uses_lowest_midi_pitch_and_separates_silence(self):
        totals = Counter()
        for notes in ({40, 47}, {35, 40}, set()):
            compare(normalize("E"), normalize("E/B"), "E:maj/5", 1, notes, totals)
        self.assertEqual(totals["bass only"], 3)
        self.assertEqual(totals["performed bass agrees"], 3)
        self.assertEqual(totals["lowest predicted"], 1)
        self.assertEqual(totals["lowest root"], 1)
        self.assertEqual(totals["lowest silent"], 1)

    def test_quality_tracks_tone_separately_from_segment_label(self):
        totals = Counter()
        for notes in ({60, 64, 71}, {60, 64, 67}):
            compare(normalize("C"), normalize("Cmaj7"), "C:maj7/1", 1, notes, totals)
        self.assertEqual(totals["maj to maj7 literal voicing"], 2)
        self.assertEqual(totals["maj to maj7 tone"], 1)

    def test_one_beat_offset_does_not_relax_boundary_matching(self):
        case = (0, 3, [{"time": 0, "name": "C"}, {"time": 1, "name": "G"}])
        chart = {"chords": [{"time": 0, "name": "C"}, {"time": 1.5, "name": "G"}]}
        annotations = [
            {"namespace": "tempo", "data": [{"value": 120}]},
            {"namespace": "chord"},
            {"namespace": "chord", "data": [
                {"time": 0, "value": "C:maj/1"}, {"time": 1, "value": "G:maj/1"},
            ]},
        ]
        totals = audit_case(case, chart, annotations)
        self.assertEqual(totals["one beat late"], 1)
        self.assertEqual(totals["matched changes"], 0)
        self.assertEqual(totals["root disagreement"], 0.5)
