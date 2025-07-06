# Song Editor View Specification

## 1. Overview

A new view in the Chord Overlay Maker application that allows users to edit the chord data and song metadata associated with a video. This view will provide a user-friendly interface for making precise adjustments to timing, chord names, and other details, and then exporting the final data as a JSON file.

## 2. Key Features

* **Metadata Editor:**
  * Allow editing of song title, artist, key, BPM, and genre.
* **Chord Data Table/List:**
  * Display chord events in a chronological list or table.
  * Each entry should show the timestamp and the chord name.
  * The currently playing chord in the video should be highlighted.
* **Editing Capabilities:**
  * **Modify Timestamp:** Manually type in a new time or use controls to nudge the time value.
  * **Modify Chord Name:** Edit the chord name text. An autocomplete feature based on known chords would be beneficial.
  * **Add New Chord:** A button to add a new chord event. The timestamp could default to the current video time.
  * **Delete Chord:** A button to remove a chord event.
* **Video Playback Integration:**
  * The editor view should be synchronized with the video player.
  * Scrubbing the video timeline should update the currently highlighted chord in the editor.
  * A "play/pause" button for the video.
* **Data Export:**
  * A "Download JSON" button to export the edited `chords.json` file.

## 3. UI Components

* **Main Layout:** A two-panel layout. Video player on one side, editor panel on the other.
* **Metadata Form:** A form with input fields for each metadata property (`songName`, `bandName`, `key`, `bpm`, `genre`).
* **Chords List:**
  * A scrollable list of chord entries.
  * Each entry will be a component with:
    * An input for the timestamp (e.g., `mm:ss.ms`).
    * An input for the chord name.
    * A delete button.
* **Action Buttons:**
  * "Add Chord" button.
  * "Download JSON" button.
  * "Save Changes" (maybe implicit or autosaved).

## 4. State Management

* The editor will need its own state to manage the `SongMetadata` and `ChordData[]`.
* This state will be initialized from the loaded `chords.json` file.
* Changes in the UI will update this local state.
* The "Download JSON" button will serialize this state into a file.

## 5. User Workflow

1. User loads a video and a `chords.json` file as they do currently.
2. User navigates to the new "Editor" view/tab.
3. The view is populated with the data from the loaded JSON.
4. User can play the video to identify areas that need changes.
5. User edits metadata fields.
6. User clicks on a chord in the list to jump the video to that timestamp.
7. User modifies the time or name of an existing chord.
8. User clicks "Add Chord" to insert a new entry at the current video time.
9. User clicks the delete icon next to a chord to remove it.
10. Once satisfied, the user clicks "Download JSON" to save their work.
