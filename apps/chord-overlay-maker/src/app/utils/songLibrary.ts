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

const STORE = 'songs';

function openLibrary(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('twangerwang-library', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function listSavedSongs(): Promise<SavedSong[]> {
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

async function updateSong(
  id: string,
  media: File,
  changes: Pick<Partial<SavedSong>, 'analysis' | 'correction' | 'practiceLoop' | 'playbackRate' | 'beats'>,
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
        store.put(song);
      };
      transaction.oncomplete = () => resolve(song);
      transaction.onabort = () => reject(transaction.error ?? new Error('Song save was interrupted.'));
    });
  } finally {
    db.close();
  }
}
