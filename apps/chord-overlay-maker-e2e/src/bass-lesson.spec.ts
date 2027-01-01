/// <reference lib="dom" />
import { expect, type Page } from '@playwright/test';
import { test, wav } from './library-fixture';

const audio = (name: string, buffer = wav) => ({ name, mimeType: 'audio/wav', buffer });
const guitar = {
  metadata: { songName: 'Original', bandName: 'House band', bpm: 100 },
  chords: [{ time: 0.6, name: 'C' }],
  study: {
    beats: [0, 0.6, 1.19], sections: [{ time: 0, cue: 'Guitar bend' }, { time: 1, cue: 'Slide' }],
    notes: [{ time: 0.65, duration: 0.2, string: 6, fret: 9, target: true }],
  },
};

function library(page: Page) {
  return page.evaluate(() => new Promise<{ id: string; correction: typeof guitar; bytes: string }[]>(resolve => {
    const request = indexedDB.open('twangerwang-library');
    request.onsuccess = () => {
      const db = request.result;
      const read = db.transaction('songs').objectStore('songs').getAll();
      read.onsuccess = async () => {
        db.close();
        resolve(await Promise.all(read.result.map(async ({ id, correction, media }) => ({
          id, correction, bytes: Array.from(new Uint8Array(await media.arrayBuffer())).join(','),
        }))));
      };
    };
  }));
}

test('creates a separate editable bass lesson and preserves the saved guitar take', async ({ libraryPage: page }) => {
  await page.goto('/');
  await page.getByTestId('song-file-input').setInputFiles(audio('reference.wav'));
  await page.getByTestId('chord-data-input').setInputFiles({
    name: 'guitar.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(guitar)),
  });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const start = button('Create bass lesson from guitar study');
  await expect(start).toBeVisible();
  await page.getByRole('tab', { name: 'Editor' }).click();
  await page.getByLabel('Chord 1 name', { exact: true }).fill('C7');
  await button('Save Changes').click();
  await page.getByRole('tab', { name: 'Setup' }).click();
  await expect(button('Open Original')).toBeVisible();
  const before = await library(page);
  expect(before).toHaveLength(1);
  await start.click();
  const form = page.getByRole('group', { name: 'New bass lesson' });
  await form.getByLabel('Isolated bass WAV').setInputFiles(audio('bass.wav'));
  await button('Cancel bass lesson').click();
  expect(await library(page)).toEqual(before);
  await start.click();
  await form.getByText(/Write bass cues/).click();
  await form.getByLabel('Bass cue 1').fill('Hold the root');
  await form.getByLabel('Isolated bass WAV').setInputFiles(audio('bass.wav'));
  await form.getByLabel('Repeated bass cue').fill('Rest');
  await button('Fill blank cues').click();
  const band = form.getByLabel(/Band WAVs/);
  await band.setInputFiles(audio('reference.wav'));
  await button('Preview bass-free mix').click();
  await expect(form.getByRole('alert')).toContainText('fresh stems');
  expect(await library(page)).toEqual(before);
  await band.setInputFiles(audio('band.wav'));
  await button('Preview bass-free mix').click();
  await form.getByLabel(/I checked the take/).check();
  await form.getByText('Align bass MIDI').click();
  await form.getByLabel(/MIDI file/).setInputFiles({
    name: 'line.mid', mimeType: 'audio/midi',
    buffer: Buffer.from([77,84,104,100,0,0,0,6,0,0,0,1,0,100,77,84,114,107,0,0,0,11,
      120,144,28,90,50,28,0,0,255,47,0]),
  });
  await form.getByLabel(/Pitched part/).selectOption('0');
  const save = button('Save separate bass lesson');
  await expect(save).toBeDisabled();
  await form.getByLabel(/I reviewed the positions/).check();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      IDBObjectStore.prototype.put = put;
      const result = put.apply(this, args);
      this.transaction.abort();
      return result;
    };
  });
  await save.click();
  await expect(form.getByRole('alert')).toContainText('Could not save');
  expect(await library(page)).toEqual(before);
  await save.click();
  await expect(button('Open Original · Bass draft')).toBeVisible();
  await page.reload();
  await button('Open Original · Bass draft').click();
  await page.getByRole('tab', { name: 'Playback' }).click();
  await button('Edit loaded bass track').click();
  const after = await library(page);
  expect(after).toHaveLength(2);
  expect(after).toContainEqual(before[0]);
  const draft = after.find(row => row.id !== before[0].id);
  expect(draft?.bytes).not.toEqual(before[0].bytes);
  expect(draft?.correction).toMatchObject({
    metadata: { bandName: 'House band', bpm: 100 },
    chords: [{ time: 0.6, name: 'C7' }],
    study: { instrument: 'bass', beats: guitar.study.beats, sections: [{ time: 0, cue: 'Hold the root' }, { time: 1, cue: 'Rest' }],
      notes: [{ time: 0.6, string: 4, fret: 0, target: false }] },
  });
});
