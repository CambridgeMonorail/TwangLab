import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const checker = fileURLToPath(new URL('./check-docs.mjs', import.meta.url));

function run(t, guide) {
  const cwd = mkdtempSync(join(tmpdir(), 'twanglab-docs-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, 'docs'));
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify({ scripts: { serve: 'unused' } })
  );
  writeFileSync(
    join(cwd, 'README.md'),
    '# 🎸 Start here\n## More\n## More\n<a name="old"></a>'
  );
  writeFileSync(join(cwd, 'docs', 'My Guide.md'), guide);
  writeFileSync(join(cwd, 'docs', 'pick.svg'), '<svg/>');
  execFileSync('git', ['init', '-q'], { cwd });
  execFileSync('git', ['add', '.'], { cwd });
  return spawnSync(process.execPath, [checker], { cwd, encoding: 'utf8' });
}

test('resolves relative, encoded, duplicate, custom and same-page anchors', (t) => {
  const result = run(
    t,
    [
      '# A **short** guide',
      '[start](../README.md#-start-here) [repeat](/README.md#more-1)',
      '[here](#a-short-guide) [encoded](My%20Guide.md#a-short-guide)',
      '[legacy][old] ![pick](./pick.svg) [web](https://example.org)',
      '',
      '[old]: ../README.md#old',
      '',
      '`pnpm serve` and `pnpm install` and `[literal](missing.md)`',
      '```sh',
      'pnpm run serve',
      '# [example](fake.md)',
      '```',
    ].join('\n')
  );
  assert.equal(result.status, 0, result.stderr);
});

test('fails with source and targets for broken references and commands', (t) => {
  const result = run(
    t,
    [
      '[moved](old.md) [heading](../README.md#gone) ![case](Pick.svg)',
      '<img src="missing.png">',
      '',
      '`pnpm bad:script`',
      '```sh',
      'pnpm run removed',
      '```',
    ].join('\n')
  );
  assert.equal(result.status, 1);
  for (const target of [
    'old.md',
    '../README.md#gone',
    'Pick.svg',
    'missing.png',
    'pnpm bad:script',
    'pnpm run removed',
  ]) {
    assert.ok(
      result.stderr
        .split('\n')
        .some(
          (line) =>
            line.startsWith('docs/My Guide.md:') && line.endsWith(target)
        ),
      result.stderr
    );
  }
});
