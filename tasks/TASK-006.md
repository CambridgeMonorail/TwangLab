# TASK-006: **Task 6: Implement PlaybackControls Component**

## Details
- **Priority**: medium
- **Status**: Completed ✅
- **Created**: 6/29/2025
- **Completed Date**: 6/29/2025

## Description
**Objective:** Create a user-friendly `PlaybackControls` component for interacting with the video.

**Key Deliverables:**
1.  Create the file `apps/chord-overlay-maker/src/app/components/PlaybackControls.tsx`.
2.  Implement the UI, including:
    -   A play/pause button that reflects the current `isPlaying` state.
    -   A scrubbable timeline/seek bar (`<input type="range">`).
    -   A display for the current time and total duration.
    -   A volume control slider.
3.  Connect the UI elements to the corresponding props (`onPlayPauseClick`, `onSeek`, `onVolumeChange`) to update the global application state.
4.  Use the provided `formatTime` utility to display time values.
5.  Style the component using Tailwind CSS for a clean and responsive layout.

**Acceptance Criteria:**
-   All control elements are rendered and functional.
-   The play/pause button correctly toggles the video's playback state.
-   The seek bar allows the user to change the video's current time.
-   Time displays are accurate and formatted correctly.
-   The volume control adjusts the video's volume.
-   The component is visually appealing and responsive.

## Notes
- Created via Huckleberry Task Manager
