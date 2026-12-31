import { expect, it } from 'vitest';
import { addBacking, prepareMix, renderMix } from './practiceMix';

function track(left: number[], right = left) {
  return { left: Float32Array.from(left), right: Float32Array.from(right), rate: 48000 };
}

function samples(blob: Blob) {
  return new Promise<DataView>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new DataView(reader.result as ArrayBuffer));
    reader.onerror = reject;
    reader.readAsArrayBuffer(blob);
  });
}

it('packs synchronous preview channels and preserves stereo, silence and fade in the backing', async () => {
  const band = track([0, 0.5, 0.1, 0], [0, -0.25, -0.05, 0]);
  const part = track([0, 0.25, 0.5, 0]);
  const mix = renderMix(band, part);
  const preview = await samples(mix.preview);
  const backing = await samples(mix.backing);
  expect(mix.gain).toBe(1);
  expect(preview.getUint32(24, true)).toBe(48000);
  expect(preview.byteLength).toBe(44 + 4 * 4);
  expect(preview.getInt16(48, true)).toBe(4096);
  expect(preview.getInt16(50, true)).toBe(8192);
  expect(backing.byteLength).toBe(44 + 6 * 4);
  for (let i = 0; i < 4; i++) {
    expect(backing.getInt16(45 + 6 * i, true) / 32768).toBeCloseTo(band.left[i], 4);
    expect(backing.getInt16(48 + 6 * i, true) / 32768).toBeCloseTo(band.right[i], 4);
  }
});

it('leaves headroom at all three levels, even when the part cancels the backing', () => {
  const band = track([1, 0, 0], [0.5, 0, 0]);
  const extra = track([0.5, 0, 0]);
  addBacking(band, extra);
  const part = track([-1, 0.5, 0]);
  const { gain } = renderMix(band, part);
  expect(gain).toBeCloseTo(0.95 / 2.5);
  expect(extra.left[0]).toBe(0.5);
  expect(part.left[0]).toBe(-1);
  expect(renderMix(track([0]), track([0])).gain).toBe(1);
});

it('rejects mismatched recordings and duplicate files before mixing', async () => {
  expect(() => renderMix(track([0]), track([0, 0]))).toThrow(/length/);
  expect(() => renderMix(track([0]), { ...track([0]), rate: 44100 })).toThrow(/rate/);
  expect(() => renderMix(track([0]), track([NaN]))).toThrow(/Invalid/);
  const song = new File([], 'band.wav');
  await expect(prepareMix(song, song, [], new AbortController().signal)).rejects.toThrow(/only once/);
});
