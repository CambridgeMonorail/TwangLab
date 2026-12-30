// Node's test runner normally returns success for skipped and TODO tests.
import { run } from 'node:test';
import { spec } from 'node:test/reporters';

const required = new Set([
  'exports four-string bass at sounding pitch with timed rests',
  'offline export, chart revision, practice movie and guide spectrum',
  'recovers from sidecar publication failures and allows a retry',
]);
const tests = run({ files: ['scripts/test-export-play-along.mjs'] });
tests.on('test:pass', ({ name }) => required.delete(name));
tests.on('test:summary', ({ counts, success }) => {
  if (!success || required.size || counts.skipped || counts.todo) {
    for (const name of required) console.error('Missing required pass:', name);
    console.error('Required export checks must run and pass without skips or TODOs.');
    process.exitCode = 1;
  }
});
tests.compose(spec).pipe(process.stdout);
