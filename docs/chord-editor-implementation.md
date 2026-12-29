> **Historical · Reviewed 29 December 2026** · [Archive](archive.md) · [Chart editing](charts.md)

# Chord Editor Implementation Guide

## Overview

This document provides a detailed implementation breakdown for the **Song Editor** feature. For current instructions, see [Review and save a chart](charts.md#review-and-save-a-chart). The implementation will create a new editor view that allows users to edit chord data and song metadata, then export the results as a JSON file.

## Architecture Overview

The Song Editor will follow the existing application patterns:

- **React functional components** with TypeScript
- **Context-based state management** using the existing `ChordMakerContext`
- **Tailwind CSS** for styling with shadcn/ui components
- **Two-panel layout** similar to the current playback view

## Implementation Tasks

### Task 1: Context and State Management Updates

**Estimated Effort:** 2-4 hours

**Files to Modify:**

- `apps/chord-overlay-maker/src/app/types/state.ts`
- `apps/chord-overlay-maker/src/app/context/ChordMakerContext.tsx`

**Subtasks:**

1. **Extend AppState interface** to include editor-specific state:

   ```typescript
   // Add to AppState
   editorState: {
     isDirty: boolean;           // Track unsaved changes
     editingChords: Chord[];     // Local copy for editing
     editingMetadata: SongMetadata | null; // Local copy for editing
   }
   ```

2. **Add context methods** for editor state management:

   ```typescript
   // Add to ChordMakerContextType
   setEditingChords: (chords: Chord[]) => void;
   setEditingMetadata: (metadata: SongMetadata | null) => void;
   setEditorDirty: (isDirty: boolean) => void;
   initializeEditor: () => void; // Copy current data to editing state
   ```

3. **Implement context setter functions** with proper state updates
4. **Update initial state** to include editor state

### Task 2: Editor View Component Structure

**Estimated Effort:** 3-5 hours

**Files to Create:**

- `apps/chord-overlay-maker/src/app/components/editor/EditorView.tsx`
- `apps/chord-overlay-maker/src/app/components/editor/EditorLayout.tsx`
- `apps/chord-overlay-maker/src/app/components/editor/index.ts`

**Subtasks:**

1. **Create EditorView component** as the main container
2. **Implement EditorLayout** with two-panel design:
   - Left panel: Video player (reuse existing `VideoContainer`)
   - Right panel: Editor controls and chord list
3. **Add responsiveness** for mobile/tablet layouts
4. **Implement data initialization** when entering editor mode

### Task 3: Metadata Editor Component

**Estimated Effort:** 2-3 hours

**Files to Create:**

- `apps/chord-overlay-maker/src/app/components/editor/MetadataEditor.tsx`

**Subtasks:**

1. **Create form component** using shadcn/ui form components:
   - Song Name input
   - Band Name input
   - Key input (with dropdown suggestions)
   - BPM input (number with validation)
   - Genre input (with autocomplete)
2. **Implement controlled inputs** with real-time updates
3. **Add validation** for numeric fields (BPM)
4. **Style with consistent design** matching app theme

### Task 4: Chord List Editor Component

**Estimated Effort:** 4-6 hours

**Files to Create:**

- `apps/chord-overlay-maker/src/app/components/editor/ChordListEditor.tsx`
- `apps/chord-overlay-maker/src/app/components/editor/ChordEntry.tsx`

**Subtasks:**

1. **Create ChordListEditor** as scrollable container:
   - Display chords in chronological order
   - Highlight currently playing chord
   - Add/remove chord functionality
2. **Implement ChordEntry component** for individual chord editing:
   - Time input with mm:ss.ms format
   - Chord name input with autocomplete
   - Delete button with confirmation
   - Validation for time format and chord names
3. **Add drag-and-drop reordering** (optional enhancement)
4. **Implement time formatting utilities** for input/display

### Task 5: Chord Time Input Component

**Estimated Effort:** 2-3 hours

**Files to Create:**

- `apps/chord-overlay-maker/src/app/components/editor/TimeInput.tsx`
- `apps/chord-overlay-maker/src/app/utils/timeFormat.ts`

**Subtasks:**

1. **Create specialized time input** component:
   - Accept time in seconds, display as mm:ss.ms
   - Real-time validation and formatting
   - Support for nudge buttons (+/- small increments)
2. **Implement time parsing/formatting utilities**:
   - Convert between seconds and mm:ss.ms format
   - Validate time format inputs
   - Handle edge cases (negative time, invalid formats)
3. **Add keyboard shortcuts** for common operations

### Task 6: Chord Name Autocomplete Component

**Estimated Effort:** 3-4 hours

**Files to Create:**

- `apps/chord-overlay-maker/src/app/components/editor/ChordAutocomplete.tsx`

**Dependencies:**

- Integrate with existing `ChordMappingService` from utils

**Subtasks:**

1. **Create autocomplete component** using shadcn/ui Combobox:
   - Query known chord names from `ChordMappingService`
   - Filter suggestions based on user input
   - Allow custom chord names not in the database
2. **Implement chord validation**:
   - Visual indicators for valid/invalid chords
   - Integration with chord diagram preview
3. **Add chord suggestions** based on song key (if available)

### Task 7: Video Player Integration

**Estimated Effort:** 2-3 hours

**Files to Modify:**

- `apps/chord-overlay-maker/src/app/components/editor/EditorView.tsx`

**Subtasks:**

1. **Integrate existing VideoContainer** in left panel
2. **Implement click-to-seek** functionality:
   - Click chord in list to jump video to that time
   - Show current playback position in chord list
3. **Add editor-specific playback controls**:
   - Quick jump buttons (±5s, ±10s)
   - Current time display with click-to-edit
4. **Sync video time** with chord list highlighting

### Task 8: Data Export Functionality

**Estimated Effort:** 2-3 hours

**Files to Create:**

- `apps/chord-overlay-maker/src/app/utils/dataExport.ts`

**Files to Modify:**

- `apps/chord-overlay-maker/src/app/components/editor/EditorView.tsx`

**Subtasks:**

1. **Implement JSON export function**:
   - Serialize edited metadata and chords
   - Match format of original JSON files
   - Handle data validation before export
2. **Add export UI**:
   - Download button with file naming
   - Preview modal showing JSON structure
   - Success/error notifications
3. **Implement data validation**:
   - Check for required fields
   - Validate chord names and times
   - Sort chords by time before export

### Task 9: Navigation and Routing

**Estimated Effort:** 1-2 hours

**Files to Modify:**

- `apps/chord-overlay-maker/src/app/types/index.ts`
- `apps/chord-overlay-maker/src/app/app.tsx`
- `apps/chord-overlay-maker/src/app/components/TabNavigation.tsx`

**Subtasks:**

1. **Add 'editor' tab** to TabValue type
2. **Update main app routing** to include EditorView
3. **Add editor tab** to navigation component
4. **Implement tab switching logic** with unsaved changes warning

### Task 10: Add/Remove Chord Operations

**Estimated Effort:** 2-3 hours

**Files to Modify:**

- `apps/chord-overlay-maker/src/app/components/editor/ChordListEditor.tsx`

**Subtasks:**

1. **Implement "Add Chord" functionality**:
   - Button to add chord at current video time
   - Insert new chord at correct chronological position
   - Focus new chord entry for immediate editing
2. **Implement "Remove Chord" functionality**:
   - Delete button with confirmation dialog
   - Update indices and maintain chronological order
   - Handle keyboard shortcuts (Delete key)
3. **Add bulk operations** (optional):
   - Select multiple chords for deletion
   - Copy/paste chord entries

### Task 11: Unsaved Changes Management

**Estimated Effort:** 2-3 hours

**Files to Create:**

- `apps/chord-overlay-maker/src/app/components/editor/UnsavedChangesDialog.tsx`

**Files to Modify:**

- `apps/chord-overlay-maker/src/app/components/editor/EditorView.tsx`

**Subtasks:**

1. **Track dirty state** for all form inputs
2. **Implement beforeunload warning** for page navigation
3. **Add unsaved changes dialog** when switching tabs
4. **Create save/discard/cancel options** with proper state management

### Task 12: Testing and Documentation

**Estimated Effort:** 3-4 hours

**Files to Create:**

- `apps/chord-overlay-maker/src/app/components/editor/EditorView.spec.tsx`
- `apps/chord-overlay-maker/src/app/components/editor/MetadataEditor.spec.tsx`
- `apps/chord-overlay-maker/src/app/components/editor/ChordListEditor.spec.tsx`

**Subtasks:**

1. **Write unit tests** for all editor components
2. **Create integration tests** for data flow
3. **Test keyboard shortcuts** and accessibility
4. **Update documentation** with editor usage instructions

## File Structure

```text
apps/chord-overlay-maker/src/app/components/editor/
├── index.ts                      # Export all editor components
├── EditorView.tsx               # Main editor container
├── EditorLayout.tsx             # Two-panel layout component
├── MetadataEditor.tsx           # Song metadata form
├── ChordListEditor.tsx          # Chord list container
├── ChordEntry.tsx               # Individual chord row
├── TimeInput.tsx                # Specialized time input
├── ChordAutocomplete.tsx        # Chord name autocomplete
└── UnsavedChangesDialog.tsx     # Confirmation dialog
```

## Dependencies

**New Dependencies Required:**

- None (uses existing shadcn/ui components)

**Existing Dependencies to Leverage:**

- `@chord-overlay-maker/utils` for chord services
- `@chord-overlay-maker/ui` for consistent components
- Existing video player and context infrastructure

## Testing Strategy

1. **Unit Testing:**
   - Test individual components in isolation
   - Mock video player and context dependencies
   - Test time formatting utilities

2. **Integration Testing:**
   - Test data flow between components
   - Test video synchronization
   - Test export functionality with sample data

3. **E2E Testing:**
   - Test complete user workflow
   - Test file import/export cycle
   - Test unsaved changes handling

## Performance Considerations

1. **Optimize chord list rendering** for songs with many chords
2. **Debounce text input updates** to avoid excessive re-renders
3. **Memoize expensive calculations** (time formatting, validation)
4. **Use virtual scrolling** for large chord lists (if needed)

## Accessibility Requirements

1. **Keyboard navigation** for all editor functions
2. **Screen reader support** with proper ARIA labels
3. **Focus management** when adding/removing chords
4. **High contrast support** for input validation states

## Future Enhancements

1. **Undo/Redo functionality** with command pattern
2. **Keyboard shortcuts** for common operations
3. **Real-time collaboration** features
4. **Import from various formats** (MIDI, ChordPro, etc.)
5. **Batch editing operations** for multiple chords
