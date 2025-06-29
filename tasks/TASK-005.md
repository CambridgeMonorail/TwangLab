# TASK-005: **Task 5: Implement VideoPlayer Component**

## Details
- **Priority**: high
- **Status**: Completed ✅
- **Created**: 6/29/2025
- **Completed Date**: 6/29/2025

## Description
**Objective:** Build the `VideoPlayer` component to handle video playback and synchronize with the application state.

**Key Deliverables:**
1.  Create the file `apps/chord-overlay-maker/src/app/components/VideoPlayer.tsx`.
2.  Use a native HTML5 `<video>` element with a `useRef` hook for direct DOM access.
3.  Implement `useEffect` hooks to manage the video's lifecycle:
    -   One to control play/pause based on the `isPlaying` prop.
    -   One to handle changes to the `videoUrl` prop, load the new source, and attach event listeners.
    -   One to handle seeking when the `currentTime` prop changes.
4.  Attach event listeners (`loadedmetadata`, `timeupdate`, `play`, `pause`, `seeked`) to the video element and call the corresponding callback props (`onLoaded`, `onTimeUpdate`, etc.) to update the global state.
5.  Ensure `URL.revokeObjectURL()` is called on cleanup to prevent memory leaks.

**Acceptance Criteria:**
-   The component renders a video element.
-   Video playback is controlled by the `isPlaying` state from the context.
-   The video's `currentTime` and `duration` are correctly reported to the global state.
-   Seeking the video via the global state works as expected.
-   The component is styled and fits within the application layout.

## Notes
- Created via Huckleberry Task Manager
