import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { request, result } from '@githubnext/projections-sdk/extractor';

// Use the provisional grid in docs/model-evaluation.md. A missing or extra
// detection stays in its time slot instead of shifting all later comparisons.
const loop = ['Dm', 'Bb', 'F', 'Am'];
const first = 0.12;
const interval = 4.36;
const entities = {};
const relationships = {};
const charts = ['dsp', 'model'].map(engine => {
  const source = 'docs/fixtures/dm-backing-track-' + engine + '-preview.json';
  const { chords } = JSON.parse(readFileSync(join(request.root, source), 'utf8'));
  return { source, chords };
});

for (let i = 0; first + i * interval < 45; i++) {
  const expected = loop[i % loop.length];
  const cycle = 'Loop ' + (1 + Math.floor(i / loop.length));
  entities[cycle] = { kind: 'cycle', label: cycle };
  const id = 'slot-' + String(i + 1).padStart(2, '0');
  const [dsp, model] = charts.map(({ chords }) =>
    chords.filter(c => Math.round((c.time - first) / interval) === i));
  const describe = events => events.map(c => c.name).join(' + ') || 'missing';
  const delta = dsp.length === 1 && model.length === 1
    ? Math.round(1000 * (model[0].time - dsp[0].time)) : null;
  const timing = delta === null ? 'unpaired' : (delta > 0 ? '+' : '') + delta + ' ms';
  const matches = events => events.length === 1 && events[0].name === expected;
  entities[id] = {
    kind: matches(dsp) && matches(model) ? 'match' : 'review',
    label: (i % 4 + 1) + ' · ' + describe(dsp) + ' → ' + describe(model) + ' · ' + timing,
    data: { expected, dsp, model, deltaMs: delta },
    evidence: charts.map(({ source }) => ({ kind: 'file', source })),
  };
  relationships['contains:' + id] = { kind: 'contains', from: cycle, to: id };
}
result({ entities, relationships });
