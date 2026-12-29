import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { posix as path } from 'node:path';
import GithubSlugger from 'github-slugger';
import { JSDOM } from 'jsdom';
import { marked } from 'marked';

const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
const files = new Set(
  execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)
);
for (const deleted of execFileSync('git', ['ls-files', '--deleted', '-z'], {
  encoding: 'utf8',
}).split('\0')) {
  files.delete(deleted);
}
const directories = new Set(['.']);
const headings = new Map();
const links = [];
const errors = new Set();

function report(file, target, reason) {
  errors.add(`${file}: ${reason} — ${target}`);
}

// These commands invoke pnpm itself or the installed Nx binary.
const commands = new Set([
  'add',
  'audit',
  'exec',
  'dlx',
  'init',
  'install',
  'list',
  'nx',
  'outdated',
  'remove',
  'update',
  'why',
]);
function checkCommands(file, text) {
  for (const line of text.split('\n')) {
    if (line.trimStart().startsWith('#')) continue;
    for (const [command, run, name] of line.matchAll(
      /\bpnpm[ \t]+(run[ \t]+)?([\w:.-]+)/g
    )) {
      if (name.startsWith('-') || (!run && commands.has(name))) continue;
      if (!Object.hasOwn(scripts, name))
        report(file, command, 'unknown package script');
    }
  }
}

function collect(file) {
  const slugger = new GithubSlugger();
  const anchors = new Set();
  headings.set(file, anchors);
  const tokens = marked.lexer(readFileSync(file, 'utf8'));
  marked.walkTokens(tokens, (token) => {
    if (token.type === 'heading') {
      const text = JSDOM.fragment(
        marked.Parser.parseInline(token.tokens)
      ).textContent;
      anchors.add(slugger.slug(text));
    } else if (token.type === 'html') {
      const fragment = JSDOM.fragment(token.text);
      for (const node of fragment.querySelectorAll('[id], a[name]')) {
        anchors.add(node.id || node.getAttribute('name'));
      }
      for (const node of fragment.querySelectorAll('a[href], img[src]')) {
        links.push([
          file,
          node.getAttribute(node.localName === 'a' ? 'href' : 'src'),
        ]);
      }
    } else if (token.type === 'link' || token.type === 'image') {
      links.push([file, token.href]);
    } else if (token.type === 'codespan' || token.type === 'code') {
      checkCommands(file, token.text);
    }
  });
}

function checkLink(file, target) {
  if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(target)) return;
  const [url, ...fragments] = target.split('#');
  let name, anchor;
  try {
    name = decodeURIComponent(url.split('?')[0]);
    anchor = decodeURIComponent(fragments.join('#'));
  } catch {
    return report(file, target, 'invalid URL encoding');
  }
  const base = name.startsWith('/') ? '.' : path.dirname(file);
  const dest = name ? path.join(base, name).replace(/\/$/, '') : file;
  if (!files.has(dest) && !directories.has(dest))
    return report(file, target, 'missing path');
  const page = directories.has(dest) ? path.join(dest, 'README.md') : dest;
  if (anchor && headings.has(page) && !headings.get(page).has(anchor)) {
    report(file, target, 'missing heading or anchor');
  }
}

// Use Git paths for case-sensitive checks even on a case-insensitive checkout.
for (const file of files) {
  for (
    let dir = path.dirname(file);
    !directories.has(dir);
    dir = path.dirname(dir)
  ) {
    directories.add(dir);
  }
  if (/\.(?:md|mdown|markdown)$/i.test(file)) collect(file);
}
for (const [file, target] of links) checkLink(file, target);
for (const error of errors) console.error(error);
console.log(
  `Checked ${headings.size} Markdown files. Found ${errors.size} errors.`
);
if (errors.size) process.exitCode = 1;
