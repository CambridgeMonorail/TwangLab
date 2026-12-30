import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { ffmpeg, ffprobe } from './video-tools.mjs';

function amplitude(file, time, frequency) {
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
    const phase = (2 * Math.PI * frequency * i) / 48000;
    x += pcm.readFloatLE(i * 4) * Math.cos(phase);
    y += pcm.readFloatLE(i * 4) * Math.sin(phase);
  }
  return Math.hypot(x, y) / 4800;
}

const cli = fileURLToPath(new URL('./export-play-along.mjs', import.meta.url));

test('offline export, chart revision, practice movie and guide spectrum', (t) => {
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
  // Revise the exported chart, keeping the first take intact.
  const revision = structuredClone(saved);
  revision.study.sections[0].cue = 'Practise without guide';
  writeFileSync(chart, JSON.stringify(revision));
  execFileSync(process.execPath, [...args, '--output', muted, '--guide', '0', '--preview']);
  const practice = JSON.parse(readFileSync(join(dir, 'muted.json'), 'utf8'));
  assert.deepEqual(practice.study, revision.study);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'test.json'), 'utf8')), saved);
  assert.equal(practice.performance.guidePercent, 0);
  assert.equal(practice.performance.preview, true);
  assert.equal(practice.performance.file, 'muted.mp4');
  const { streams } = JSON.parse(execFileSync(ffprobe, [
    '-v', 'error', '-show_streams', '-of', 'json', muted,
  ]));
  assert.deepEqual(streams.map(stream => stream.codec_name), ['h264', 'aac']);
  assert.equal(Number(streams[0].nb_frames), saved.performance.frames);
  // Compare the 440 Hz component before and after the six-second guide block boundary.
  for (const time of [5.88, 6.02]) {
    assert.ok(amplitude(output, time, 440) > 0.001);
    assert.ok(amplitude(muted, time, 80) > 0.001, 'practice backing is silent');
    assert.ok(amplitude(muted, time, 440) < 0.001);
  }
});

// Inject chart publication failures at the filesystem boundary, after the CLI's preflight.
test('recovers from sidecar publication failures and allows a retry', (t) => {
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
  const hook = join(dir, 'failure.mjs');
  writeFileSync(hook, `
    import fs from 'node:fs';
    import { syncBuiltinESMExports } from 'node:module';
    const link = fs.linkSync;
    fs.linkSync = (source, dest) => {
      if (dest.endsWith('take.json')) {
        const movie = dest.slice(0, -5) + '.mp4';
        if (!fs.statSync(movie).size) throw new Error('Expected a published movie');
        if (process.env.CHART_FAILURE === 'disk-full') {
          throw Object.assign(new Error('ENOSPC: simulated full disk'), { code: 'ENOSPC' });
        }
        fs.writeFileSync(dest, 'other chart', { flag: 'wx' });
        if (process.env.CHART_FAILURE === 'replace-movie') {
          fs.unlinkSync(movie);
          fs.writeFileSync(movie, 'other movie', { flag: 'wx' });
        }
      }
      link(source, dest);
    };
    syncBuiltinESMExports();
  `);
  function failPublication(scenario, expectedError) {
    const failed = spawnSync(process.execPath, ['--import', hook, ...args], {
      encoding: 'utf8', env: { ...process.env, CHART_FAILURE: scenario },
    });
    assert.equal(failed.status, 1, failed.stderr);
    assert.match(failed.stderr, expectedError);
    assert.deepEqual(readdirSync(dir).filter(name => name.startsWith('.twanglab-')), []);
  }
  failPublication('replace-movie', /EEXIST/);
  assert.equal(readFileSync(sidecar, 'utf8'), 'other chart');
  assert.equal(readFileSync(output, 'utf8'), 'other movie');
  rmSync(output);
  rmSync(sidecar);
  failPublication('chart-collision', /EEXIST/);
  assert.equal(readFileSync(sidecar, 'utf8'), 'other chart');
  assert.equal(existsSync(output), false, 'left a movie without its chart');
  rmSync(sidecar);

  failPublication('disk-full', /ENOSPC: simulated full disk/);
  assert.equal(existsSync(output), false);
  assert.equal(existsSync(sidecar), false);
  execFileSync(process.execPath, args);
  assert.ok(existsSync(output));
  assert.deepEqual(JSON.parse(readFileSync(sidecar, 'utf8')).study.notes, notes.slice(0, 1));
});

test('exports four-string bass at sounding pitch with timed rests', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'twanglab-bass-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const audio = join(dir, 'silence.wav');
  const chart = fileURLToPath(new URL('../docs/fixtures/bass-crossing.json', import.meta.url));
  const output = join(dir, 'bass.mp4');
  execFileSync(ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '4', audio]);
  execFileSync(process.execPath, [cli, '--audio', audio, '--chart', chart, '--output', output, '--preview']);
  const saved = JSON.parse(readFileSync(join(dir, 'bass.json'), 'utf8'));
  assert.deepEqual(saved.study, JSON.parse(readFileSync(chart, 'utf8')).study);
  assert.equal(saved.performance.frames, 120);
  assert.ok(amplitude(output, 0.1, 41.2) > 0.001, 'expected low E1');
  assert.ok(amplitude(output, 2.1, 98) > 0.001, 'expected G2');
  assert.ok(amplitude(output, 2.1, 98) > 5 * amplitude(output, 1.88, 98), 'expected a gap before G');
});
