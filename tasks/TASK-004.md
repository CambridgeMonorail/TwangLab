# TASK-004: Implement FileInputs Component

## Details

- **Priority**: high
- **Status**: Completed ✅
- **Created**: 6/29/2025
- **Completed Date**: 6/29/2025

## Description

**Objective:** Develop the `FileInputs` React component to allow users to select local video and chord data files.

**Key Deliverables:**

1. Create the file `apps/chord-overlay-maker/src/app/components/FileInputs.tsx`.
2. Implement the UI with two file input elements: one for video (`.mp4`) and one for chord data (`.txt`).
3. Implement the `handleVideoFileChange` function to create an object URL from the selected video file and update the application state using `setVideoUrl`.
4. Implement the `handleCombinedChordData` function to read the text file, parse its content into an array of `Chord` objects, and update the state using `setChords`.
5. Style the component using Tailwind CSS as described in the requirements.

**Acceptance Criteria:**

- The component renders correctly with two distinct file inputs.
- Selecting a video file updates the `videoUrl` in the global state.
- Selecting a chord data file correctly parses the data and updates the `chords` array in the global state.
- The component is styled and responsive.
- File handling logic is robust and accounts for cases where no file is selected.

## Notes

- Created via Huckleberry Task Manager
