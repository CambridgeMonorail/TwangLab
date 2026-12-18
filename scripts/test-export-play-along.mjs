import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

// Inject a competing writer at the filesystem boundary, after the CLI's preflight.
test('recovers from a sidecar collision and allows a retry', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'twanglab-recovery-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const audio = join(dir, 'backing.wav');
  const output = join(dir, 'take.mp4');
  const sidecar = join(dir, 'take.json');
  const chart = join(dir, 'study.json');
  const fixture = JSON.parse(readFileSync(new URL('../docs/fixtures/leave-four-open.json', import.meta.url)));
  const { beats, notes, sections } = fixture.study;
  writeFileSync(chart, JSON.stringify({
    chords: fixture.chords.slice(0, 1),
    study: { beats: beats.slice(0, 2), notes: notes.slice(0, 1), sections: sections.slice(0, 1) },
  }));
  execFileSync(ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=48000', '-t', '3', audio]);
  const args = [cli, '--audio', audio, '--chart', chart, '--output', output];
  const collision = join(dir, 'collision.mjs');
  writeFileSync(collision, `
    import fs from 'node:fs';
    import { syncBuiltinESMExports } from 'node:module';
    const link = fs.linkSync;
    fs.linkSync = (source, dest) => {
      if (dest.endsWith('take.json')) {
        fs.writeFileSync(dest, 'other chart', { flag: 'wx' });
        if (process.env.REPLACE_MOVIE === '1') {
          const movie = dest.slice(0, -5) + '.mp4';
          fs.unlinkSync(movie);
          fs.writeFileSync(movie, 'other movie', { flag: 'wx' });
        }
      }
      link(source, dest);
    };
    syncBuiltinESMExports();
  `);
  function collide(replaceMovie) {
    const failed = spawnSync(process.execPath, ['--import', collision, ...args], {
      encoding: 'utf8', env: { ...process.env, REPLACE_MOVIE: replaceMovie ? '1' : '0' },
    });
    assert.equal(failed.status, 1, failed.stderr);
    assert.match(failed.stderr, /EEXIST/);
    assert.equal(readFileSync(sidecar, 'utf8'), 'other chart');
  }
  collide(true);
  assert.equal(readFileSync(output, 'utf8'), 'other movie');
  rmSync(output);
  rmSync(sidecar);
  collide(false);
  assert.equal(existsSync(output), false, 'left a movie without its chart');
  rmSync(sidecar);
  execFileSync(process.execPath, args);
  assert.ok(existsSync(output));
  assert.deepEqual(JSON.parse(readFileSync(sidecar, 'utf8')).study.notes, notes.slice(0, 1));
});
