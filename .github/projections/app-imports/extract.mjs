import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, posix } from 'node:path';
import { request, result } from '@githubnext/projections-sdk/extractor';

// Use the local parser even when the examined commit is a source-only copy.
const ts = createRequire(request.checkout ? join(request.checkout, 'package.json') : import.meta.url)('typescript');
const root = 'apps/chord-overlay-maker/src/app/';
const sources = request.files().filter(file => file.startsWith(root) &&
  /\.tsx?$/.test(file) && !/\.(spec|test)\./.test(file));

function area(file) {
  const name = file.slice(root.length).replace(/\.tsx?$/, '');
  if (/^context\/playbackClock|^utils\/mediaFrames/.test(name)) return 'Media clock';
  if (/^(context|state)\//.test(name)) return 'Song state';
  if (/^components\/editor\//.test(name)) return 'Editor';
  if (/^components\/chords\//.test(name)) return 'Chord explorer';
  if (/^components\/(Video|Playback|PracticeLoop|InfoBox|Vignette)/.test(name)) return 'Playback';
  if (/^components\/Practice|^utils\/(navigator|practiceNavigator|fretboard)/.test(name)) return 'Navigator';
  if (name === 'utils/keySuggestion') return 'Key suggestion';
  if (name === 'components/ChordOverlay') return 'Overlay';
  if (name === 'components/SetupView') return 'Setup';
  if (name === 'utils/songLibrary') return 'Song library';
  if (name === 'utils/timeline') return 'Timeline';
  if (name === 'utils/validation') return 'Validation';
  if (name === 'app') return 'App';
}

const areas = new Map(sources.map(file => [file.replace(/\.tsx?$/, ''), area(file)]));
const entities = {};
const relationships = {};
for (const file of sources.sort()) {
  const from = area(file);
  if (!from) continue;
  entities[from] = { kind: 'feature', label: from };
  const source = ts.createSourceFile(file, readFileSync(join(request.root, file), 'utf8'), ts.ScriptTarget.Latest);
  function visit(node) {
    const dynamic = ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword;
    const specifier = dynamic ? node.arguments[0] :
      ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly && node.moduleSpecifier;
    if (specifier && ts.isStringLiteral(specifier) && specifier.text.startsWith('.')) {
      const to = areas.get(posix.join(posix.dirname(file), specifier.text));
      if (to && from !== to) {
        const kind = dynamic ? 'dynamic' : 'static';
        const edge = relationships[from + ':' + kind + ':' + to] ??= { from, to, kind, label: kind, evidence: [] };
        edge.evidence.push({ kind: 'file', source: file });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
result({ entities, relationships });
