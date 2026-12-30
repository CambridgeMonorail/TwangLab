> **Superseded · Reviewed 29 December 2026** · [Archive](../docs/archive.md) · [Recording flow](../docs/architecture.md)

# TASK-013: Improve screen layout and UX with tabbed interface or routing - separate upload controls from playback view to maximize screen real estate during song playback

## Details
- **Priority**: high
- **Status**: To Do
- **Created**: 6/30/2025

## Description

Improve screen layout and UX with tabbed interface or routing - separate upload controls from playback view to maximize screen real estate during song playback

## Problem Statement

Current issues with the layout:
- Very long page showing all controls simultaneously 
- Upload controls remain visible during playback (unnecessary)
- Format guide takes up significant space (should be in help section)
- Limited screen real estate for video during playback
- Poor user flow - no clear separation between setup and playback phases

## Acceptance Criteria

- [ ] Implement tabbed interface OR routing system to separate concerns
- [ ] Create distinct "Setup" and "Playback" views/tabs
- [ ] Move format guide to dedicated help section/modal
- [ ] Maximize video size and chord timeline visibility during playback
- [ ] Provide easy way to return to setup when needed
- [ ] Maintain all existing functionality
- [ ] Ensure responsive design works on mobile devices
- [ ] Smooth transitions between views

## Proposed Solution Options

### Option 1: Tabbed Interface (Recommended)
```
[Setup] [Playback] [Help]
```
- **Setup Tab**: File uploads, current file status, quick settings
- **Playback Tab**: Full-screen video player with timeline bar and metadata
- **Help Tab**: Format guide, instructions, FAQ

### Option 2: Route-based Navigation  
```
/setup → /player → /help
```
- Separate routes for each major section
- Browser back/forward support
- Bookmarkable states

### Option 3: Progressive Disclosure
- Start with upload interface
- Auto-transition to playback when files loaded
- Collapsible sections for setup controls

## Detailed Requirements

### Setup View/Tab
**Content:**
- File upload dropzones (video + chord data)
- File status indicators
- Basic playback controls setup
- "Start Playing" button (transitions to playback view)
- Link to help/format guide

**Layout:**
- Centered, focused design
- Larger upload areas
- Clear visual hierarchy
- Minimal distractions

### Playback View/Tab  
**Content:**
- Full-size video player
- Timeline bar with chord overlay
- Song metadata display (top-left)
- Playback controls
- Small "Change Files" button (returns to setup)
- Debug info (toggleable)

**Layout:**
- Maximize video real estate
- Timeline bar at bottom
- Minimal UI chrome
- Focus on content consumption

### Help View/Tab
**Content:**
- Chord data format guide (moved from main interface)
- JSON format examples and specifications
- Text format examples (for migration reference)
- Supported chord types
- Troubleshooting guide
- FAQ section

**Layout:**
- Well-organized documentation layout
- Searchable/filterable content
- Copy-to-clipboard examples
- Clear categorization

## User Flow

1. **Initial Load**: User lands on Setup tab
2. **File Upload**: User uploads video and chord data
3. **Auto-transition**: Once both files loaded, "Start Playing" button becomes prominent
4. **Playback**: User clicks "Start Playing" → switches to Playback tab
5. **Return to Setup**: User can click "Change Files" to return to Setup tab
6. **Help Access**: Help tab always accessible from any view

## Technical Implementation

### Files to Create/Modify

**New Components:**
- `apps/chord-overlay-maker/src/app/components/TabNavigation.tsx`
- `apps/chord-overlay-maker/src/app/components/SetupView.tsx` 
- `apps/chord-overlay-maker/src/app/components/PlaybackView.tsx`
- `apps/chord-overlay-maker/src/app/components/HelpView.tsx`

**Modified Components:**
- `apps/chord-overlay-maker/src/app/app.tsx` (main layout restructure)
- `apps/chord-overlay-maker/src/app/components/MainLayout.tsx`
- `apps/chord-overlay-maker/src/app/components/FileInputs.tsx` (move to SetupView)

**New State Management:**
- Add current view/tab state to context
- View transition logic
- Maintain file state across views

### Tab Navigation Component

```typescript
interface TabNavigationProps {
  activeTab: 'setup' | 'playback' | 'help';
  onTabChange: (tab: 'setup' | 'playback' | 'help') => void;
  hasFiles: boolean; // Controls playback tab availability
}
```

### View State Management

```typescript
interface ViewState {
  currentView: 'setup' | 'playback' | 'help';
  canPlayback: boolean; // Based on file availability
}
```

## Design Considerations

### Visual Design
- Use shadcn/ui Tab components for consistency
- Maintain current color scheme and branding
- Smooth animations between views
- Loading states for view transitions

### Mobile Responsiveness
- Collapsible tab bar on small screens
- Touch-friendly navigation
- Optimized video player for mobile
- Swipe gestures for tab switching (optional)

### Accessibility
- Keyboard navigation between tabs
- ARIA labels for tab interface
- Focus management during transitions
- Screen reader announcements for view changes

### Performance
- Lazy load help content
- Maintain video/audio state during tab switches
- Efficient re-rendering strategies
- Memory management for large video files

## Migration Strategy

1. **Phase 1**: Create new tab structure while maintaining current layout
2. **Phase 2**: Move components into appropriate tabs/views
3. **Phase 3**: Remove old layout, enable tab functionality
4. **Phase 4**: Polish transitions and responsive behavior

## Success Metrics

- [ ] Video player gets significantly more screen space
- [ ] Setup process feels more focused and streamlined
- [ ] Format guide is easily accessible but not intrusive
- [ ] Smooth user flow from setup to playback
- [ ] Mobile experience is significantly improved
- [ ] All existing functionality preserved
- [ ] Zero accessibility regressions

## Notes

- Created via Huckleberry Task Manager
- Should be implemented after metadata tasks (TASK-010, TASK-011, TASK-012)
- Consider user testing with the new flow
- May require updates to existing tests
