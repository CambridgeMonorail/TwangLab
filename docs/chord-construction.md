> **Historical · Reviewed 29 December 2026** · [Archive](archive.md) · [Playback and rendering](development.md#playback-and-rendering)

# Chord Construction Pipeline

This document outlines the process of transforming chord names from an input file into visual guitar chord diagrams rendered on the screen. The pipeline involves several key components that work together to parse, map, and render the chord shapes.

## 1. Input Chord Data

The process begins with a JSON file containing the song's metadata and a timeline of chords. Each chord object includes the chord's name and its timestamp in the song.

The following example uses timestamps in seconds.

```json
{
  "metadata": {
    "songName": "Practice Loop",
    "bandName": "Example Band",
    "key": "D major",
    "bpm": 106,
    "genre": "Folk Rock"
  },
  "chords": [
    {
      "name": "Bm",
      "time": 0.0
    },
    {
      "name": "G",
      "time": 10.0
    }
  ]
}
```

## 2. Chord Name to Fingering Mapping

The application needs to convert a simple chord name (e.g., "Bm") into a detailed fingering structure that can be used to draw a diagram. This is the responsibility of the `ChordMappingService`. This service contains a comprehensive library of chord shapes, mapping chord names to their corresponding finger and barre positions on the guitar fretboard.

**Input:** A string representing the chord name.

- **Example:** `"Bm"`

**Output:** A `ChordFingering` object.

- **Type Definition (`libs/utils/src/lib/chord-mapping.service.ts`):**

  ```typescript
  export type ChordFingering = {
    fingers: Array<[number, number | string, string?]>;

    barres?: Array<{
      fromString: number;
      toString: number;
      fret: number;
      text?: string;
    }>;

    position?: number;
    title?: string;
  };
  ```

  The `fingers` property is an array of tuples, where each tuple represents a single finger placement on the fretboard. The structure of each tuple is `[string, fret, finger]`:

  - `string`: The guitar string number, where `1` is the high E string and `6` is the low E string.
  - `fret`: The fret number to be pressed on that string. A value of `0` indicates an open string, while `'x'` signifies a muted or unplayed string.
  - `finger` (optional): The finger to use, where `"1"` is the index finger, `"2"` is the middle, `"3"` is the ring, and `"4"` is the pinky.

- **Example for "Bm":**

  ```json
  {
    "fingers": [
      [1, 2, "1"],
      [2, 3, "2"],
      [3, 4, "3"],
      [4, 4, "4"]
    ],
    "barres": [
      { "fromString": 1, "toString": 5, "fret": 2 }
    ],
    "position": 2
  }
  ```

## 3. Rendering the SVG Diagram

Once the application has the `ChordFingering` data, it passes this information to the `ChordDiagramRenderer`. This service, located in `libs/utils/src/lib/chord-diagram-renderer.ts`, uses the `svguitar` library to generate a scalable vector graphic (SVG) of the chord diagram.

The `ChordDiagramRenderer` is highly configurable, allowing for customization of colors, sizes, and styles to ensure the diagrams are clear and aesthetically pleasing on the video overlay. It also includes a caching mechanism to optimize performance by avoiding re-rendering of the same chord diagrams.

The renderer takes the `ChordFingering` data and transforms it into the `SVGuitarChordData` format expected by the `svguitar` library.

**Input:** A `ChordFingering` object.

**Output:** A `ChordDiagramResult` object containing the SVG string.

- **Type Definition (`libs/utils/src/lib/chord-diagram-renderer.ts`):**

  ```typescript
  export type ChordDiagramResult = {
    svg: string;
    fromCache: boolean;
    chordSymbol: string;
    error?: string;
  };
  ```

- **Example SVG (truncated):**

  ```xml
  <svg width="120" height="140" ...>
    <!-- SVG content for the chord diagram -->
  </svg>
  ```

**Key Data Structures in `chord-diagram-renderer.ts`:**

- `SVGuitarChordData`: Defines the structure for fingers and barres.
- `SVGuitarOptions`: Provides configuration for the diagram's appearance.
- `ChordDiagramResult`: The output, containing the SVG string and metadata.

## 4. Displaying in the UI

The final step is to take the generated SVG string and display it within a React component. This component positions the chord diagram on the video overlay at the correct time, as specified in the input JSON file. The use of SVG ensures that the diagrams are crisp and responsive, adapting to different screen sizes and resolutions without loss of quality.

**Input:** The SVG string from the `ChordDiagramResult`.

**Output:** A rendered React component displaying the chord diagram.

## Summary Diagram

The entire process can be visualized as a simple pipeline:

```mermaid
graph TD
    A[Input: chords.json<br/>(e.g., "Bm")] --> B{ChordMappingService};
    B --> C[Output: ChordFingering Object];
    C --> D{ChordDiagramRenderer};
    D --> E[Output: SVG String];
    E --> F[UI: React Component];
    F --> G[Display: Video Overlay];
```
