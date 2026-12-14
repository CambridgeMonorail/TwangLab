import { describe, expect, it } from 'vitest';
import { placeChordLabels } from './chordLabelLayout';

describe('placeChordLabels', () => {
  it('keeps a long active label and the next cue that fits in a dense turnaround', () => {
    const labels = [
      { name: 'E7', x: 148, width: 40, state: 'past' },
      { name: 'Am7(♭5)/E♭', x: 179, width: 130, state: 'current' },
      { name: 'Am', x: 205, width: 40, state: 'upcoming' },
      { name: 'Dm7', x: 272, width: 40, state: 'upcoming' },
      { name: 'Em7', x: 300, width: 40, state: 'upcoming' },
    ] as const;
    expect(placeChordLabels([...labels], 358).map(label => label.name))
      .toEqual(['Am7(♭5)/E♭', 'Dm7']);
  });

  it('keeps past and future context when their measured blocks fit', () => {
    const labels = [
      { x: 350, width: 72, state: 'past' },
      { x: 480, width: 130, state: 'current' },
      { x: 610, width: 72, state: 'upcoming' },
    ] as const;
    expect(placeChordLabels([...labels], 1120)).toHaveLength(3);
  });

  it('keeps the active label in bounds when its event scrolls off screen', () => {
    expect(placeChordLabels([{ x: -200, width: 140, state: 'current' }], 120))
      .toEqual([{ x: 60, width: 108, state: 'current' }]);
  });
});
