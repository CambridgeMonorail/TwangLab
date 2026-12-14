type ChordLabel = {
  x: number;
  width: number;
  state: 'current' | 'upcoming' | 'past';
};

const gap = 6;

export function placeChordLabels<T extends ChordLabel>(
  labels: T[],
  canvasWidth: number,
  orderedPreview = false
): (T & { isCue?: boolean })[] {
  const placed: (T & { isCue?: boolean })[] = [];
  const upcoming = labels.filter(label => label.state === 'upcoming').sort((a, b) => a.x - b.x);
  const [next, ...later] = upcoming;
  const current = labels.find(label => label.state === 'current');
  const innerWidth = canvasWidth - 2 * gap;
  if (innerWidth <= gap) return placed;

  const nextWidth = next ? Math.min(next.width, current ? (innerWidth - gap) / 2 : innerWidth) : 0;
  let nextLeft = gap;
  if (current) {
    const currentSpace = next ? innerWidth - nextWidth - gap : innerWidth;
    const width = orderedPreview
      ? Math.min(current.width, Math.max(0, 2 * Math.min(current.x - gap, gap + currentSpace - current.x)))
      : Math.min(current.width, currentSpace);
    const x = Math.max(gap + width / 2, Math.min(current.x, gap + currentSpace - width / 2));
    placed.push({ ...current, width, x });
    nextLeft = x + width / 2 + gap;
  }

  // Keep the immediate next chord at its timestamp whenever it fits.
  // A displaced cue is explicitly marked so its position is not read as time.
  if (next) {
    const x = Math.max(nextLeft + nextWidth / 2, Math.min(next.x, canvasWidth - gap - nextWidth / 2));
    placed.push({ ...next, width: nextWidth, x, isCue: x !== next.x });
    nextLeft = x + nextWidth / 2 + gap;
  }

  if (orderedPreview) {
    for (const label of later) {
      const left = Math.max(nextLeft, label.x - label.width / 2);
      if (left + label.width > canvasWidth - gap) break;
      placed.push({ ...label, x: left + label.width / 2 });
      nextLeft = left + label.width + gap;
    }
    return placed;
  }

  const past = labels.filter(label => label.state === 'past').sort((a, b) => b.x - a.x);
  for (const label of [...later, ...past]) {
    const halfWidth = label.width / 2;
    if (label.x - halfWidth < gap || label.x + halfWidth > canvasWidth - gap) continue;
    if (placed.some(other => Math.abs(other.x - label.x) < (other.width + label.width) / 2 + gap)) continue;
    placed.push(label);
  }

  return placed;
}
