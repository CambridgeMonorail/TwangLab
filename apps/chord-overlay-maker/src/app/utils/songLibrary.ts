import { PLAYBACK_RATES } from '../constants';
import { readBeatTimes } from './beatLoop';
import { isRecord, validateChordData } from './validation';
import type { ChordData } from '../types/data';
import type { PracticeLoop } from '../types/state';

export interface SavedSong {
  id: string;
  media: File;
  updatedAt: number;
  analysis?: ChordData;
  correction?: ChordData;
  practiceLoop?: PracticeLoop;
  playbackRate?: number;
  beats?: number[];
}

export function preferredSongChart({ analysis, correction }: Pick<SavedSong, 'analysis' | 'correction'>) {
  if (!correction || !analysis?.metadata) return correction ?? analysis;
  const key = correction.metadata?.key ?? analysis.metadata.key;
  const bpm = correction.metadata?.bpm ?? analysis.metadata.bpm;
  if (key === undefined && bpm === undefined) return correction;
  return { ...correction, metadata: { ...correction.metadata, key, bpm } };
}

const STORE = 'songs';
const pendingWrites = new Map<string, Promise<SavedSong>>();

function openLibrary(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    // Keep the original database name so existing songs and edits survive the rebrand.
    const request = indexedDB.open('twangerwang-library', 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      if (blocked) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      blocked = true;
      reject(new Error('The song library is blocked by another tab.'));
    };
  });
}

function readLoop(value: unknown): PracticeLoop | undefined {
  if (!isRecord(value)) return;
  const { start, end, enabled } = value;
  if (typeof start !== 'number' || !Number.isFinite(start) || start < 0 || typeof enabled !== 'boolean') return;
  if (end !== undefined && (typeof end !== 'number' || !Number.isFinite(end) || end <= start)) return;
  return { start, end, enabled };
}

// Read old and partially damaged records independently. Never repair or delete
// stored data on read, even when only one of the two charts can be recovered.
export function readLibrary(records: readonly unknown[]) {
  const songs: SavedSong[] = [];
  const warnings: string[] = [];
  for (const record of records) {
    if (!isRecord(record) || typeof record.id !== 'string' || !record.id || !(record.media instanceof File)) {
      warnings.push('A library entry has no usable recording and was skipped.');
      continue;
    }
    const { id, media } = record;
    const updatedAt = typeof record.updatedAt === 'number' && Number.isFinite(record.updatedAt)
      ? record.updatedAt : 0;
    const song: SavedSong = { id, media, updatedAt };
    for (const field of ['analysis', 'correction'] as const) {
      if (record[field] === undefined) continue;
      const result = validateChordData(record[field]);
      if (result.isValid) song[field] = result.chart;
      else warnings.push(`${media.name} — could not load the saved ${field}. ${result.errors[0]}`);
    }
    song.practiceLoop = readLoop(record.practiceLoop);
    song.beats = readBeatTimes(record.beats);
    if (typeof record.playbackRate === 'number' && PLAYBACK_RATES.includes(record.playbackRate)) {
      song.playbackRate = record.playbackRate;
    }
    songs.push(song);
  }
  return { songs: songs.sort((a, b) => b.updatedAt - a.updatedAt), warnings };
}

export async function listSavedSongs() {
  await Promise.allSettled(pendingWrites.values());
  const db = await openLibrary();
  try {
    const records = await new Promise<unknown[]>((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return readLibrary(records);
  } finally {
    db.close();
  }
}

export function saveSongAnalysis(id: string, media: File, chart: ChordData, beats?: number[]) {
  return updateSong(id, media, { analysis: chart, ...(beats ? { beats } : {}) });
}

export function saveSongChart(id: string, media: File, kind: 'analysis' | 'correction', chart: ChordData) {
  return updateSong(id, media, { [kind]: chart });
}

export function savePracticeLoop(id: string, media: File, practiceLoop?: PracticeLoop) {
  return updateSong(id, media, { practiceLoop });
}

export function savePlaybackRate(id: string, media: File, playbackRate: number) {
  return updateSong(id, media, { playbackRate });
}

type SongChanges = Pick<Partial<SavedSong>, 'analysis' | 'correction' | 'practiceLoop' | 'playbackRate' | 'beats'>;

function updateSong(id: string, media: File, changes: SongChanges): Promise<SavedSong> {
  // Order writes before opening IndexedDB, even if a preceding transaction aborts.
  const write = () => writeSong(id, media, changes);
  const pending = pendingWrites.get(id);
  const result = pending ? pending.then(write, write) : write();
  pendingWrites.set(id, result);
  const clear = () => {
    if (pendingWrites.get(id) === result) pendingWrites.delete(id);
  };
  void result.then(clear, clear);
  return result;
}

async function writeSong(
  id: string,
  media: File,
  changes: SongChanges,
): Promise<SavedSong> {
  const db = await openLibrary();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      const request = store.get(id);
      let song: SavedSong;
      request.onsuccess = () => {
        const previous = request.result as SavedSong | undefined;
        song = {
          ...previous,
          id,
          media: previous?.media ?? media,
          updatedAt: Date.now(),
          ...changes,
        };
        try {
          store.put(song);
        } catch (error) {
          transaction.abort();
          reject(error);
        }
      };
      transaction.oncomplete = () => resolve(song);
      transaction.onabort = () => reject(transaction.error ?? new Error('Song save was interrupted.'));
    });
  } finally {
    db.close();
  }
}
