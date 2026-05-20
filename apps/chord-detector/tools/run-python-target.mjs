#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const target = process.argv[2];
const args = process.argv.slice(3);
const isWindows = process.platform === 'win32';
const venvPython = join(process.cwd(), '.venv', isWindows ? 'Scripts/python.exe' : 'bin/python');

function pythonExecutable(preferVenv = true) {
  if (preferVenv && existsSync(venvPython)) {
    return venvPython;
  }

  return isWindows ? 'python' : 'python3';
}

function run(command, commandArgs) {
  const result = spawnSync(command, commandArgs, {
    cwd: process.cwd(),
    stdio: 'inherit',
    shell: false,
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  process.exit(result.status ?? 1);
}

function runChecked(command, commandArgs) {
  const result = spawnSync(command, commandArgs, {
    cwd: process.cwd(),
    stdio: 'inherit',
    shell: false,
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (target === 'setup') {
  const basePython = pythonExecutable(false);
  runChecked(basePython, ['-m', 'venv', '.venv']);
  runChecked(venvPython, ['-m', 'pip', 'install', '--upgrade', 'pip']);
  run(venvPython, ['-m', 'pip', 'install', '-e', '.[test]']);
}

if (target === 'pytest') {
  run(pythonExecutable(), ['-m', 'pytest', ...args]);
}

if (target === 'cli') {
  run(pythonExecutable(), ['-m', 'chord_detector.cli', ...args]);
}

console.error(`Unknown detector target "${target}". Expected setup, pytest, or cli.`);
process.exit(1);
