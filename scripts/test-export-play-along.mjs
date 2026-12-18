import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { ffmpeg } from './video-tools.mjs';

const cli = fileURLToPath(new URL('./export-play-along.mjs', import.meta.url));

test('export a new study and protect existing takes', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'twanglab-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const audio = join(dir, 'test backing.wav');
  const chart = join(dir, 'study.json');
  const output = join(dir, 'test.mp4');
  const args = [cli, '--audio', audio, '--chart', chart];
  execFileSync(ffmpeg, [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=80:sample_rate=48000:duration=6.412',
    audio,
  ]);
  const study = {
    notes: [{ time: 5.85, string: 1, fret: 5, duration: 0.5, target: true }],
    beats: [0, 1, 2, 3, 4, 5, 6],
    sections: [{ time: 0, cue: 'Hold A' }],
  };
  writeFileSync(
    chart,
    JSON.stringify({ chords: [{ name: 'Am', time: 0 }], study, performance: { guidePercent: 65 } })
  );
  function fail(pattern, ...options) {
    const result = spawnSync(process.execPath, [...args, ...options], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, pattern);
  }
  fail(/outside the repository/, '--output', join(process.cwd(), 'forbidden.mp4'));
  fail(/between 0 and 100/, '--guide', '101');
  execFileSync(process.execPath, [...args, '--output', output]);
  const saved = JSON.parse(readFileSync(join(dir, 'test.json'), 'utf8'));
  assert.deepEqual(saved.study, study);
  assert.equal(saved.performance.guidePercent, 65);
  assert.equal(saved.performance.frames, 193);
  assert.equal(saved.performance.samples, 307776);
  fail(/Already exists/, '--output', output);
  const muted = join(dir, 'muted.mp4');
  execFileSync(process.execPath, [...args, '--output', muted, '--guide', '0', '--preview']);
  assert.equal(JSON.parse(readFileSync(join(dir, 'muted.json'), 'utf8')).performance.guidePercent, 0);
  // Compare the 440 Hz component before and after the six-second guide block boundary.
  function amplitude(file, time) {
    const pcm = execFileSync(ffmpeg, [
      '-v',
      'error',
      '-i',
      file,
      '-ss',
      String(time),
      '-t',
      '0.1',
      '-ac',
      '1',
      '-f',
      'f32le',
      '-',
    ]);
    let x = 0,
      y = 0;
    for (let i = 0; i < 4800; i++) {
      const phase = (2 * Math.PI * 440 * i) / 48000;
      x += pcm.readFloatLE(i * 4) * Math.cos(phase);
      y += pcm.readFloatLE(i * 4) * Math.sin(phase);
    }
    return Math.hypot(x, y) / 4800;
  }
  for (const time of [5.88, 6.02]) {
    assert.ok(amplitude(output, time) > 0.001);
    assert.ok(amplitude(muted, time) < 0.001);
  }
});
