import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv from 'ajv';
import { buildRenderChart } from './dataExport';
import { prepareStudy } from './offlineStudy';
import { validateChordData } from './validation';

const schema = readFileSync(resolve(__dirname, '../../../../../docs/chord-data-schema.json'), 'utf8');
const matchesSchema = new Ajv({ strict: true }).compile(JSON.parse(schema));
const chords = [{ name: 'Dm7', time: 2.25 }, { name: 'N.C.', time: 0 }];

describe('published chord chart schema', () => {
  it.each([
    { label: 'bare unsorted array', chart: chords },
    { label: 'object without metadata', chart: { chords } },
    { label: 'legacy fields', chart: { chords, key: 'Bbm', bpm: 60, genre: 'Acoustic blues' } },
    { label: 'null metadata fallback', chart: { chords, metadata: null, bpm: 200 } },
    { label: 'nested metadata takes precedence', chart: {
      chords, bpm: 0, metadata: { key: '  f# MINOR ', bpm: 95.5, genre: 'x'.repeat(50) },
    } },
    { label: 'extra fields', chart: {
      chords: [{ name: ' C ', time: 0, duration: 2 }], beats: [], metadata: { source: 'manual', songName: 'a'.repeat(100) },
    } },
  ])('accepts $label', ({ chart }) => {
    expect(validateChordData(chart).isValid).toBe(true);
    expect(matchesSchema(chart)).toBe(true);
  });

  it.each([
    { chart: {} }, { chart: [] }, { chart: { chords: [] } },
    { chart: [chords[0], chords[0]] },
    { chart: [{ name: '  \t', time: 0 }] }, { chart: [{ name: 'D' }] },
    { chart: [{ name: 'C', time: -0.1 }] }, { chart: [{ name: 'C', time: '1' }] },
    { chart: { chords, metadata: [] } }, { chart: { chords, metadata: null, bpm: 201 } },
    { chart: { chords, key: 'H minor' } }, { chart: { chords, metadata: { key: 'Cmaj7' } } },
    { chart: { chords, metadata: { bpm: 59.9 } } }, { chart: { chords, bpm: '90' } },
    { chart: { chords, songName: 'x'.repeat(101) } }, { chart: { chords, bandName: 'x'.repeat(101) } },
    { chart: { chords, metadata: { genre: 'x'.repeat(51) } } },
  ])('rejects invalid chart %#', ({ chart }) => {
    expect(validateChordData(chart).isValid).toBe(false);
    expect(matchesSchema(chart)).toBe(false);
  });

  it('keeps the lesson guide and full example usable in Setup and offline export', () => {
    const docs = resolve(__dirname, '../../../../../docs');
    const guide = readFileSync(resolve(docs, 'navigator-song-study.md'), 'utf8');
    const example = guide.split('```json')[1].split('```')[0];
    const full = readFileSync(resolve(docs, 'fixtures/leave-four-open.json'), 'utf8');
    const bass = readFileSync(resolve(docs, 'fixtures/bass-crossing.json'), 'utf8');
    for (const [source, duration] of [[example, 4], [full, 234.8135], [bass, 4]] as const) {
      const chart = JSON.parse(source);
      expect(matchesSchema(chart)).toBe(true);
      expect(validateChordData(chart).isValid).toBe(true);
      const saved = buildRenderChart({ ...chart, guideMuted: false, guideVolume: 0.55 });
      const renderChart = JSON.parse(JSON.stringify(saved));
      expect(renderChart).toEqual({ ...JSON.parse(source), performance: { guidePercent: 55 } });
      expect(prepareStudy(renderChart, duration)).toEqual(chart);
      expect(matchesSchema(renderChart)).toBe(true);
      expect(validateChordData(renderChart)).toEqual(validateChordData(chart));
    }
  });

  it.each([['bass', 4, true], ['bass', 5, false], ['guitar', 6, true], [undefined, 6, true], ['other', 1, false]])(
    'checks %s string %s in both schema and importer', (instrument, string, accepted) => {
      const chart = { chords, study: {
        instrument, beats: [], sections: [{ time: 0, cue: 'Open' }],
        notes: [{ time: 0, string, fret: 0, duration: 1, target: true }],
      } };
      expect(matchesSchema(chart)).toBe(accepted);
      expect(validateChordData(chart).isValid).toBe(accepted);
    },
  );

  it('leaves timestamp collisions between different chords to the importer', () => {
    const chart = [{ name: 'Dm', time: 1 }, { name: 'C', time: 1 }];
    expect(matchesSchema(chart)).toBe(true);
    expect(validateChordData(chart).isValid).toBe(false);
  });
});
