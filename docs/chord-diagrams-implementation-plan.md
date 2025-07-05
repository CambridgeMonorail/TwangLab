# Chord Diagrams Implementation Plan

A structured approach to implementing SVGuitar chord diagrams above scrolling chord names in the chord overlay video player.

## Phase 1: Foundation & Dependencies

### Task 1.1: Dependency Analysis & Installation

- [ ] **Research SVGuitar package** - Verify latest version and compatibility
- [ ] **Choose mapping strategy** - Evaluate Option A (runtime), B (JSON), or C (custom)
- [ ] **Install core dependencies**:

  ```bash
  pnpm add svguitar
  # If choosing Option A:
  pnpm add chord-fingering @tonaljs/chord
  ```

- [ ] **Add TypeScript types** if needed
- [ ] **Update package.json** in affected projects

**Files to modify:**

- `apps/chord-overlay-maker/package.json`
- `libs/utils/package.json` (if utility functions go here)

**Acceptance Criteria:**

- All dependencies install without conflicts
- TypeScript compilation passes
- No breaking changes to existing functionality

### Task 1.2: Type Definitions

- [ ] **Create chord diagram types** in `apps/chord-overlay-maker/src/app/types/`
- [ ] **Define SVGuitar interfaces**:

  ```ts
  export type ChordFingering = {
    fingers: Array<[number, number | string, string?]>;
    barres?: Array<{
      fromString: number;
      toString: number;
      fret: number;
      text: string;
    }>;
    position?: number;
    title?: string;
  };

  export type ChordDiagramCache = Map<string, {
    svg: string;
    fingering: ChordFingering;
    lastUsed: number;
  }>;
  ```

- [ ] **Export from index.ts**

**Files to create/modify:**

- `apps/chord-overlay-maker/src/app/types/chords.ts`
- `apps/chord-overlay-maker/src/app/types/index.ts`

## Phase 2: Core Utilities

### Task 2.1: Chord Mapping Utility

- [ ] **Create chord mapping service** in `libs/utils/src/lib/`
- [ ] **Implement chosen strategy** (recommend Option A for flexibility):

  ```ts
  export class ChordMappingService {
    private cache = new Map<string, ChordFingering>();
    
    getChordFingering(symbol: string): ChordFingering | null;
    normalizeChordSymbol(symbol: string): string;
    clearCache(): void;
  }
  ```

- [ ] **Add error handling** for unknown chords
- [ ] **Write unit tests** for mapping logic

**Files to create:**

- `libs/utils/src/lib/chord-mapping.service.ts`
- `libs/utils/src/lib/chord-mapping.service.spec.ts`

### Task 2.2: SVGuitar Wrapper Utility

- [ ] **Create SVGuitar wrapper** in `libs/utils/src/lib/`
- [ ] **Implement diagram renderer**:

  ```ts
  export class ChordDiagramRenderer {
    private cache = new Map<string, string>();
    
    renderChordDiagram(
      symbol: string, 
      fingering: ChordFingering,
      container: HTMLElement,
      options?: SVGuitarOptions
    ): Promise<string>;
    
    getCachedDiagram(symbol: string): string | null;
    clearCache(): void;
  }
  ```

- [ ] **Configure default styling** (size, colors, fonts)
- [ ] **Add responsive sizing logic**
- [ ] **Write unit tests**

**Files to create:**

- `libs/utils/src/lib/chord-diagram-renderer.ts`
- `libs/utils/src/lib/chord-diagram-renderer.spec.ts`

## Phase 3: UI Integration

### Task 3.1: ChordOverlay Component Enhancement

- [ ] **Analyze current ChordOverlay component** structure
- [ ] **Add chord diagram container** above chord text:

  ```tsx
  <div className="chord-display-container">
    <div className="chord-diagram-container" />
    <div className="chord-text-container">{chordName}</div>
  </div>
  ```

- [ ] **Import chord utilities**:

  ```ts
  import { ChordMappingService, ChordDiagramRenderer } from '@chord-overlay-maker/utils';
  ```

- [ ] **Add state for diagram visibility**:

  ```ts
  const [showDiagrams, setShowDiagrams] = useState(true);
  const diagramRenderer = useMemo(() => new ChordDiagramRenderer(), []);
  ```

**Files to modify:**

- `apps/chord-overlay-maker/src/app/components/ChordOverlay.tsx`

### Task 3.2: Chord Diagram Rendering Logic

- [ ] **Add useEffect for chord changes**:

  ```tsx
  useEffect(() => {
    if (currentChord && showDiagrams) {
      renderChordDiagram(currentChord.name);
    }
  }, [currentChord, showDiagrams]);
  ```

- [ ] **Implement diagram rendering function**
- [ ] **Handle loading states** (skeleton/placeholder)
- [ ] **Add error fallback** for unknown chords
- [ ] **Optimize re-renders** with useMemo/useCallback

**Files to modify:**

- `apps/chord-overlay-maker/src/app/components/ChordOverlay.tsx`

### Task 3.3: Styling & Layout

- [ ] **Create Tailwind classes** for chord diagram layout:

  ```css
  .chord-display-container {
    @apply flex flex-col items-center space-y-2;
  }
  .chord-diagram-container {
    @apply w-16 h-20 sm:w-20 sm:h-24 md:w-24 md:h-28;
  }
  ```

- [ ] **Ensure responsive design** across breakpoints
- [ ] **Test positioning** above chord text
- [ ] **Add smooth transitions** for diagram changes
- [ ] **Handle diagram aspect ratios**

**Files to modify:**

- `apps/chord-overlay-maker/src/app/components/ChordOverlay.tsx`
- `apps/chord-overlay-maker/tailwind.config.js` (if custom classes needed)

## Phase 4: User Controls & Settings

### Task 4.1: Diagram Toggle Control

- [ ] **Add toggle to PlaybackControls** or settings panel:

  ```tsx
  <Button
    variant="ghost"
    size="sm"
    onClick={() => setShowDiagrams(!showDiagrams)}
  >
    <Guitar className="w-4 h-4" />
    {showDiagrams ? 'Hide' : 'Show'} Diagrams
  </Button>
  ```

- [ ] **Add to ChordMakerContext** if global state needed
- [ ] **Persist setting** in localStorage

**Files to modify:**

- `apps/chord-overlay-maker/src/app/components/PlaybackControls.tsx`
- `apps/chord-overlay-maker/src/app/context/ChordMakerContext.tsx` (optional)

### Task 4.2: Diagram Style Options

- [ ] **Add style configuration**:
  - Hand-drawn vs clean style
  - Color themes (light/dark)
  - Size options (small/medium/large)
- [ ] **Create settings modal/panel**
- [ ] **Implement style switching logic**

**Files to create/modify:**

- `apps/chord-overlay-maker/src/app/components/DiagramSettings.tsx`
- `apps/chord-overlay-maker/src/app/types/settings.ts`

## Phase 5: Performance & Polish

### Task 5.1: Performance Optimization

- [ ] **Implement LRU cache** with 200+ entries:

  ```ts
  class LRUCache<K, V> {
    private cache = new Map<K, V>();
    constructor(private maxSize: number) {}
    // Implementation
  }
  ```

- [ ] **Add cache eviction policy**
- [ ] **Pre-render common chords** during app initialization
- [ ] **Consider Web Worker** for heavy computation (optional)
- [ ] **Profile memory usage** and optimize

**Files to create/modify:**

- `libs/utils/src/lib/lru-cache.ts`
- `libs/utils/src/lib/chord-preloader.ts`

### Task 5.2: Testing & Quality Assurance

- [ ] **Write component tests** with @testing-library/react:

  ```ts
  test('renders chord diagram when chord is active', async () => {
    // Test implementation
  });
  ```

- [ ] **Add E2E tests** with Playwright for diagram rendering
- [ ] **Test responsive behavior** across device sizes
- [ ] **Validate accessibility** (alt text, keyboard navigation)
- [ ] **Performance testing** (render times, memory usage)

**Files to create:**

- `apps/chord-overlay-maker/src/app/components/ChordOverlay.spec.tsx`
- `apps/chord-overlay-maker-e2e/src/chord-diagrams.spec.ts`

### Task 5.3: Documentation & Examples

- [ ] **Update README** with chord diagram feature
- [ ] **Create usage examples** in docs
- [ ] **Document configuration options**
- [ ] **Add troubleshooting guide**

**Files to create/modify:**

- `README.md`
- `docs/chord-diagrams-usage.md`
- `docs/troubleshooting.md`

## Implementation Order

### Sprint 1: Foundation (Estimated: 2-3 days)

1. Task 1.1: Dependencies
2. Task 1.2: Type Definitions
3. Task 2.1: Chord Mapping Utility

### Sprint 2: Core Integration (Estimated: 3-4 days)

1. Task 2.2: SVGuitar Wrapper
2. Task 3.1: ChordOverlay Enhancement
3. Task 3.2: Rendering Logic

### Sprint 3: UI & UX (Estimated: 2-3 days)

1. Task 3.3: Styling & Layout
2. Task 4.1: Toggle Control
3. Basic testing and validation

### Sprint 4: Polish & Performance (Estimated: 2-3 days)

1. Task 4.2: Style Options
2. Task 5.1: Performance Optimization
3. Task 5.2: Comprehensive Testing

### Sprint 5: Documentation & Release (Estimated: 1-2 days)

1. Task 5.3: Documentation
2. Final QA and polish
3. Release preparation

## Success Criteria

### Functional Requirements

- [ ] Chord diagrams render above scrolling chord names
- [ ] Diagrams update in real-time with timeline
- [ ] User can toggle diagram visibility
- [ ] Responsive design works on all device sizes
- [ ] Performance impact is minimal (< 16ms render time)

### Technical Requirements

- [ ] Clean, maintainable TypeScript code
- [ ] Proper error handling for unknown chords
- [ ] Efficient caching with memory management
- [ ] Comprehensive test coverage (>80%)
- [ ] Follows existing code patterns and architecture

### User Experience

- [ ] Smooth, responsive interactions
- [ ] Accessible to screen readers
- [ ] Intuitive controls and settings
- [ ] Consistent visual design with app theme
- [ ] No impact on existing video playback performance

## Risk Mitigation

### Technical Risks

- **Bundle size increase**: Monitor with webpack-bundle-analyzer
- **Performance impact**: Profile with React DevTools
- **SVGuitar compatibility**: Test with edge cases early

### UX Risks

- **Visual clutter**: A/B test diagram positioning
- **Mobile usability**: Test on actual devices
- **Accessibility**: Use automated testing tools

---

*This plan should be executed incrementally with regular validation runs (`pnpm run validate`) after each task completion.*
