from chord_detector.cli import main


def test_cli_rejects_missing_input(tmp_path):
    output = tmp_path / "out.json"

    assert main(["analyze", str(tmp_path / "missing.wav"), "--out", str(output)]) == 1


def test_fixture_validator_reports_pending_fixtures():
    assert main(["validate-fixtures", "fixtures"]) == 0

