import pytest

from chord_detector.validation import ChordValidationError, assert_valid_chord_data, normalize_chord_data


def test_validates_canonical_output():
    assert_valid_chord_data(
        {
            "metadata": {"songName": "Song", "bpm": 120},
            "chords": [{"name": "C", "time": 0.0}, {"name": "Am", "time": 4.0}],
        }
    )


def test_rejects_unsorted_times():
    with pytest.raises(ChordValidationError):
        assert_valid_chord_data(
            {"chords": [{"name": "G", "time": 4.0}, {"name": "C", "time": 0.0}]}
        )


def test_rejects_invalid_bpm():
    with pytest.raises(ChordValidationError):
        assert_valid_chord_data({"metadata": {"bpm": 220}, "chords": [{"name": "C", "time": 0.0}]})


def test_normalizes_chords_before_export():
    data = normalize_chord_data(
        {"metadata": {"songName": ""}, "chords": [{"name": " G ", "time": 3}, {"name": "C", "time": 0}]}
    )

    assert data == {"chords": [{"name": "C", "time": 0.0}, {"name": "G", "time": 3.0}]}

