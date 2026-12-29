> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Local analysis](local-analysis.md)

# Chord Detector Implementation Tasks

## Overview

Implementing automatic chord detection feature for MP4 files without companion JSON files using the `chord_detector` WebAssembly library.

**Design Document**: See `docs/chord detector.md` for detailed technical specifications and architecture.

## Task Breakdown

### Phase 1: Dependencies & Setup

- [x] **TASK-CD-001**: Install `chord_detector` npm package
- [x] **TASK-CD-002**: Update `tsconfig.app.json` to include `webworker` types
- [x] **TASK-CD-003**: Configure Vite/build to handle WASM assets
- [x] **TASK-CD-004**: Update `project.json` assets configuration for WASM files

### Phase 2: Web Worker Implementation

- [x] **TASK-CD-005**: Create `apps/chord-overlay-maker/src/app/workers/` directory
- [x] **TASK-CD-006**: Implement `chord-worker.ts` with detectChords integration
- [x] **TASK-CD-007**: Add TypeScript types for worker message interface
- [x] **TASK-CD-008**: Test worker in isolation (basic functionality)

### Phase 3: Audio Processing Pipeline

- [x] **TASK-CD-009**: Create audio decoding utility function (`decodeAudioData`)
- [x] **TASK-CD-010**: Implement PCM extraction and mono conversion
- [x] **TASK-CD-011**: Add audio format validation and error handling
- [x] **TASK-CD-012**: Test audio processing with sample MP4 files

### Phase 4: UI Integration - File Loading Logic

- [x] **TASK-CD-013**: Modify file input handling to detect MP4 without JSON
- [x] **TASK-CD-014**: Implement sibling JSON file detection logic
- [x] **TASK-CD-015**: Add trigger logic for chord detection vs JSON loading
- [x] **TASK-CD-016**: Update file input UI to handle both scenarios

### Phase 5: UI Integration - Progress & Feedback

- [ ] **TASK-CD-017**: Add toast notification system (if not already present)
- [ ] **TASK-CD-018**: Implement "Generating chords..." progress indicator
- [ ] **TASK-CD-019**: Add loading spinner during chord detection
- [ ] **TASK-CD-020**: Handle and display error messages (codec/worker failures)

### Phase 6: State Management Integration

- [ ] **TASK-CD-021**: Update context/state to handle generated chords
- [ ] **TASK-CD-022**: Inject detected chords into existing timeline component
- [ ] **TASK-CD-023**: Ensure chord editor works with generated chords
- [ ] **TASK-CD-024**: Test chord editing and timeline interaction

### Phase 7: Data Handling & Export

- [ ] **TASK-CD-025**: Implement JSON download functionality for generated chords
- [ ] **TASK-CD-026**: Add "Save Generated Chords" UI option
- [ ] **TASK-CD-027**: Handle user-imported JSON override of generated chords
- [ ] **TASK-CD-028**: Ensure data consistency between generated and imported chords

### Phase 8: Error Handling & Edge Cases

- [ ] **TASK-CD-029**: Implement unsupported codec error handling
- [ ] **TASK-CD-030**: Add worker failure fallback messaging
- [ ] **TASK-CD-031**: Handle empty/invalid MP4 files gracefully
- [ ] **TASK-CD-032**: Test with various MP4 formats and codecs

### Phase 9: Testing & Validation

- [ ] **TASK-CD-033**: Write unit tests for worker functionality
- [ ] **TASK-CD-034**: Write unit tests for audio processing utilities
- [ ] **TASK-CD-035**: Write integration tests for file loading logic
- [ ] **TASK-CD-036**: Add E2E tests for complete workflow
- [ ] **TASK-CD-037**: Test with local video files

### Phase 10: Performance & Polish

- [ ] **TASK-CD-038**: Optimize worker performance and memory usage
- [ ] **TASK-CD-039**: Add proper TypeScript typing throughout
- [ ] **TASK-CD-040**: Code review and refactoring
- [ ] **TASK-CD-041**: Update documentation and comments
- [ ] **TASK-CD-042**: Final validation with `pnpm run validate`

## Notes

- **Target Browser**: Chrome-only initially (WebAssembly + Web Workers)
- **Non-destructive**: User JSON always takes precedence over generated chords
- **Integration**: Should work seamlessly with existing editor components
- **Future**: Leave hooks for IndexedDB caching and alternative libraries

## Dependencies

- `chord_detector` NPM package
- Existing editor components (timeline, chord editor)
- Toast/notification system (create if needed)
- File input handling (extend existing)

## Success Criteria

- [ ] User can load MP4 without JSON and see auto-generated chords
- [ ] Chord detection runs in background without blocking UI
- [ ] Generated chords appear in timeline and are editable
- [ ] User can save generated chords as JSON
- [ ] All error cases are handled gracefully
- [ ] No regression in existing functionality
