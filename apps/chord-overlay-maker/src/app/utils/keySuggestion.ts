import { isValidKey, MUSICAL_KEYS, type MusicalKey } from '../constants/metadata';
import type { Chord } from '../types/data';
import { chordHarmony, noteNames, scaleFromKey } from './fretboard';
import { navigatorChart } from './practiceNavigator';

export function suggestKey(chart: readonly Chord[], savedKey?: string): MusicalKey | undefined {
  if (savedKey?.trim()) return;

  // Skip unrecognised or incomplete chords and voicings without a major or minor triad.
  const triads = navigatorChart(chart).flatMap(({ name }) => {
    const { triad } = chordHarmony(name);
    if (!triad) return [];
    const [root, third, fifth] = triad;
    const thirdInterval = (third - root + 12) % 12;
    return (fifth - root + 12) % 12 === 7 && (thirdInterval === 3 || thirdInterval === 4)
      ? [{ root, thirdInterval }]
      : [];
  });

  const opening = triads[0];
  const ending = triads.at(-1);
  if (!opening || opening.root !== ending?.root || opening.thirdInterval !== ending.thirdInterval) return;

  // Require a return home and both the fourth and fifth degrees. This also allows
  // minor blues with a minor v or major V, without assuming every chart has one key.
  const intervals = new Set(triads.map(({ root }) => (root - opening.root + 12) % 12));
  if (!intervals.has(5) || !intervals.has(7)) return;
  if (triads.some(({ root, thirdInterval }) =>
    root === opening.root && thirdInterval !== opening.thirdInterval
  )) return;

  const quality = opening.thirdInterval === 3 ? 'minor' : 'major';
  const tonic = noteNames[opening.root].replace('♯', '#').replace('♭', 'b');
  const preferred = quality === 'minor' ? tonic + 'm' : tonic;
  if (isValidKey(preferred)) return preferred;

  return Object.keys(MUSICAL_KEYS).filter(isValidKey).find(key => {
    const scale = scaleFromKey(key);
    return scale.tonic === opening.root && scale.quality === quality;
  });
}
