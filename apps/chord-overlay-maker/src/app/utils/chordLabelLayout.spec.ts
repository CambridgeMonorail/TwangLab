import { describe, expect, it } from 'vitest';
import { placeChordLabels } from './chordLabelLayout';

describe('placeChordLabels', () => {
  it('keeps a long active label and reserves room for the immediate next chord', () => {
    const labels = [
      { name: 'E7', x: 148, width: 40, state: 'past' },
      { name: 'Am7(♭5)/E♭', x: 179, width: 130, state: 'current' },
      { name: 'Am', x: 205, width: 40, state: 'upcoming' },
      { name: 'Dm7', x: 272, width: 40, state: 'upcoming' },
      { name: 'Em7', x: 300, width: 40, state: 'upcoming' },
    ] as const;
    const placed = placeChordLabels([...labels], 358);
    expect(placed.map(label => label.name)).toEqual(['Am7(♭5)/E♭', 'Am']);
    expect(placed[1]).toMatchObject({ x: 270, isCue: true });
  });

  it('keeps past and future context when their measured blocks fit', () => {
    const labels = [
      { x: 350, width: 72, state: 'past' },
      { x: 480, width: 130, state: 'current' },
      { x: 610, width: 72, state: 'upcoming' },
    ] as const;
    expect(placeChordLabels([...labels], 1120)).toHaveLength(3);
  });

  it('keeps a distant next chord visible even when its time is offscreen', () => {
    const labels = [
      { x: 179, width: 50, state: 'current' },
      { x: 500, width: 40, state: 'upcoming' },
    ] as const;
    expect(placeChordLabels([...labels], 358)[1]).toMatchObject({ x: 332, isCue: true });
  });

  it('keeps the active label in bounds when its event scrolls off screen', () => {
    expect(placeChordLabels([{ x: -200, width: 140, state: 'current' }], 120))
      .toEqual([{ x: 60, width: 108, state: 'current' }]);
  });
});
