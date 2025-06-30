# TASK-008: Remove text file input functionality from the application - Product management has specified that text file input should be removed as an input option for chord data

## Details

- **Priority**: high
- **Status**: Completed ✅
- **Created**: 6/30/2025
- **Completed Date**: 6/30/2025

## Description

Remove text file input functionality from the application - Product management has specified that text file input should be removed as an input option for chord data

## Acceptance Criteria

- [ ] Remove text file (.txt) from accept attribute in FileInputs component
- [ ] Remove text file parsing functions (`parseTextChordData`)
- [ ] Keep JSON file support intact
- [ ] Update file validation to only accept JSON files
- [ ] Update UI labels to reflect JSON-only support
- [ ] Update unit tests to remove text file test cases
- [ ] Ensure error messages guide users to JSON format

## Files to Modify

- `apps/chord-overlay-maker/src/app/components/FileInputs.tsx`
- `apps/chord-overlay-maker/src/app/components/FileInputs.spec.tsx`

## Technical Details

- Remove `.txt` and `text/plain` from accept attribute
- Remove `parseTextChordData` function and its usage
- Update file type validation logic
- Modify chord data input instructions to show JSON format only
- Update error messages to guide users to JSON format

## Notes

- Created via Huckleberry Task Manager
- Keep JSON parsing functionality intact
- Maintain backward compatibility in data structure (only remove UI input)
