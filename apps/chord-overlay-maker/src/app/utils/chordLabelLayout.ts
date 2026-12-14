type ChordLabel = {
  x: number;
  width: number;
  state: 'current' | 'upcoming' | 'past';
};

const gap = 6;

export function placeChordLabels<T extends ChordLabel>(
  labels: T[],
  canvasWidth: number
): T[] {
  const placed: T[] = [];
  const current = labels.find(label => label.state === 'current');
  if (current) {
    const width = Math.min(current.width, canvasWidth - 2 * gap);
    placed.push({
      ...current,
      width,
      x: Math.max(gap + width / 2, Math.min(current.x, canvasWidth - gap - width / 2)),
    });
  }

  // Reserve room for the next changes before filling in the recent history.
  const upcoming = labels.filter(label => label.state === 'upcoming').sort((a, b) => a.x - b.x);
  const past = labels.filter(label => label.state === 'past').sort((a, b) => b.x - a.x);
  for (const label of [...upcoming, ...past]) {
    const halfWidth = label.width / 2;
    if (label.x - halfWidth < gap || label.x + halfWidth > canvasWidth - gap) continue;
    if (placed.some(other => Math.abs(other.x - label.x) < (other.width + label.width) / 2 + gap)) continue;
    placed.push(label);
  }

  return placed;
}
