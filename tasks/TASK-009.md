> **Superseded · Reviewed 29 December 2026** · [Archive](../docs/archive.md) · [Chart editing](../docs/charts.md)

# TASK-009: Update Chord Data Format Guide documentation to reflect removal of text file input and focus on JSON format only

## Details

- **Priority**: medium
- **Status**: Completed ✅
- **Created**: 6/30/2025
- **Completed Date**: 6/30/2025

## Description

Update Chord Data Format Guide documentation to reflect removal of text file input and focus on JSON format only

## Acceptance Criteria

- [ ] Remove all references to text file format (.txt)
- [ ] Update format guide to show enhanced JSON format with metadata
- [ ] Remove text format examples and instructions
- [ ] Update file acceptance documentation
- [ ] Add examples of new metadata fields
- [ ] Ensure documentation matches implementation

## Files to Modify

- `README.md` (project overview and usage instructions)
- `docs/Requirements.md` (main documentation)
- `apps/chord-overlay-maker/src/app/components/FileInputs.tsx` (inline format guide)
- Any other documentation files mentioning text format

## Documentation Updates Required

### Remove

- Text format examples ("C 1.5", "Am 3.2" etc.)
- References to `.txt` file acceptance
- Text parsing documentation
- "Legacy text format" sections
- Any README sections describing text file input

### Add

- Enhanced JSON format with metadata examples
- New metadata field descriptions (songName, bandName, key, bpm)
- Validation rules for metadata fields
- Migration guide from text to JSON format
- Updated README usage examples with JSON format
- README section on new metadata features

### Update

- File input examples to show JSON only
- Code samples to reflect new structure
- Error handling documentation
- README installation and usage instructions
- Project description to reflect JSON-only input

## Content Requirements

- Show both simple chord array and enhanced metadata formats
- Include practical examples with real song data
- Document optional nature of metadata fields
- Provide clear migration path for existing users
- Update README with current feature set and capabilities
- Ensure README examples match new JSON-only approach
- Update project description to reflect enhanced metadata support

## Notes

- Created via Huckleberry Task Manager
- Should be updated after implementation tasks are complete
- Coordinate with TASK-008 (text removal) and TASK-010 (JSON enhancement)
