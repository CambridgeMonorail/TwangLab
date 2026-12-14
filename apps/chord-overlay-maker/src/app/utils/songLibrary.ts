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

export async function listSavedSongs(): Promise<SavedSong[]> {
  await Promise.allSettled(pendingWrites.values());
  const db = await openLibrary();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).getAll();
      request.onsuccess = () => resolve(
        (request.result as SavedSong[]).sort((a, b) => b.updatedAt - a.updatedAt),
      );
      request.onerror = () => reject(request.error);
    });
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
