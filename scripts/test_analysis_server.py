import io
import json
import subprocess
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from analysis_server import AnalysisServer


class AnalysisJobsTest(unittest.TestCase):
    def setUp(self):
        # Exercise the same job manager as HTTP without binding a TCP port.
        with patch.object(AnalysisServer, 'server_bind'), patch.object(AnalysisServer, 'server_activate'):
            self.server = AnalysisServer(0, 'chordotomy')
        self.addCleanup(self.server.server_close)

    def assert_available(self):
        self.assertTrue(self.server.slot.acquire(blocking=False))
        self.server.slot.release()

    def run_job(self, side_effect):
        directory = TemporaryDirectory()
        media = Path(directory.name) / 'recording.wav'
        self.server.slot.acquire()
        with patch('analysis_server.subprocess.run', side_effect=side_effect):
            self.server.analyze('job', directory, media, 'Test')
        self.assertFalse(media.parent.exists())
        self.assert_available()
        return self.server.jobs['job']

    def test_unexpected_worker_failure_releases_capacity(self):
        with self.assertLogs(level='ERROR'):
            result = self.run_job(RuntimeError('unexpected worker failure'))
        self.assertEqual(result['status'], 'failed')

    def test_timeout_releases_capacity(self):
        result = self.run_job(subprocess.TimeoutExpired('chordotomy', 600))
        self.assertIn('timed out', result['error'])

    def test_success_returns_only_json_safe_beats(self):
        def analyze(command, **kwargs):
            Path(command[-1]).write_text(json.dumps({
                'schema_version': 12, 'source': {'duration': 2}, 'segments': [],
                'beats': [0, 1, float('nan'), 1, -1, 5],
            }), encoding='utf-8')
        result = self.run_job(analyze)
        self.assertEqual(result['status'], 'complete')
        self.assertEqual(result['beats'], [0, 1])
        json.dumps(result, allow_nan=False)

    def test_uploaded_job_completes_and_evicts_only_the_oldest_result(self):
        self.server.jobs.update({str(i): {'status': 'complete'} for i in range(16)})

        def analyze(command, **kwargs):
            media = Path(command[2])
            self.assertEqual(media.read_bytes(), b'data')
            Path(command[-1]).write_text(json.dumps({
                'schema_version': 12, 'source': {'duration': 1}, 'segments': [],
            }), encoding='utf-8')

        with patch('analysis_server.subprocess.run', side_effect=analyze):
            job_id = self.server.submit(io.BytesIO(b'data'), 4, '.wav', 'Test')
            self.assertTrue(self.server.slot.acquire(timeout=3))
            self.server.slot.release()
        self.assertEqual(self.server.jobs[job_id]['status'], 'complete')
        self.assertNotIn('0', self.server.jobs)
        self.assertEqual(len(self.server.jobs), 16)

    def test_partial_upload_frees_slot(self):
        with self.assertRaises(EOFError):
            self.server.submit(io.BytesIO(b'x'), 5, '.wav', 'Test')
        self.assert_available()
        self.assertFalse(self.server.jobs)

    def test_busy_does_not_read_upload(self):
        self.server.slot.acquire()
        stream = io.BytesIO(b'x')
        self.assertIsNone(self.server.submit(stream, 1, '.wav', 'Test'))
        self.assertEqual(stream.tell(), 0)

    def test_failed_start_removes_job_and_files(self):
        with patch('analysis_server.threading.Thread') as thread:
            thread.return_value.start.side_effect = RuntimeError('thread unavailable')
            with self.assertRaises(RuntimeError):
                self.server.submit(io.BytesIO(b'x'), 1, '.wav', 'Test')
            media = thread.call_args.kwargs['args'][2]
            self.assertFalse(media.parent.exists())
        self.assert_available()
        self.assertFalse(self.server.jobs)
