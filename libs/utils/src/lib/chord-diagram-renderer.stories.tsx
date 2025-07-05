import type { Meta, StoryObj } from '@storybook/react';
import { useState, useEffect } from 'react';
import { ChordDiagramRenderer, type SVGuitarOptions } from './chord-diagram-renderer';
import { ChordMappingService, type ChordFingering } from './chord-mapping.service';

// Sample chord fingerings for demonstration
const sampleChords: Record<string, ChordFingering> = {
  'C': {
    fingers: [
      [2, 3, '3'], // B string, 3rd fret, ring finger
      [3, 2, '2'], // G string, 2nd fret, middle finger
      [5, 1, '1'], // A string, 1st fret, index finger
    ],
    title: 'C',
  },
  'G': {
    fingers: [
      [1, 3, '3'], // High E string, 3rd fret, ring finger
      [6, 3, '2'], // Low E string, 3rd fret, middle finger
    ],
    title: 'G',
  },
  'Am': {
    fingers: [
      [2, 1, '1'], // B string, 1st fret, index finger
      [3, 2, '3'], // G string, 2nd fret, ring finger
      [4, 2, '2'], // D string, 2nd fret, middle finger
    ],
    title: 'Am',
  },
  'F': {
    fingers: [
      [1, 1, '1'], // High E string, 1st fret, index finger
      [2, 1, '1'], // B string, 1st fret, index finger
      [3, 2, '2'], // G string, 2nd fret, middle finger
      [4, 3, '4'], // D string, 3rd fret, pinky
      [5, 3, '3'], // A string, 3rd fret, ring finger
      [6, 1, '1'], // Low E string, 1st fret, index finger
    ],
    barres: [
      { fromString: 1, toString: 6, fret: 1 }
    ],
    position: 1,
    title: 'F',
  },
  'Bm': {
    fingers: [
      [1, 2, '1'], // High E string, 2nd fret, index finger
      [2, 3, '2'], // B string, 3rd fret, middle finger
      [3, 4, '3'], // G string, 4th fret, ring finger
      [4, 4, '4'], // D string, 4th fret, pinky
    ],
    barres: [
      { fromString: 5, toString: 1, fret: 2 }
    ],
    position: 2,
    title: 'Bm',
  }
};

// React wrapper component for displaying chord diagrams
interface ChordDiagramDisplayProps {
  chordSymbol: string;
  fingering?: ChordFingering;
  options?: Partial<SVGuitarOptions>;
  useRealService?: boolean;
}

const ChordDiagramDisplay: React.FC<ChordDiagramDisplayProps> = ({ 
  chordSymbol, 
  fingering, 
  options,
  useRealService = false 
}) => {
  const [svgContent, setSvgContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [fromCache, setFromCache] = useState(false);

  useEffect(() => {
    const renderDiagram = async () => {
      setLoading(true);
      setError('');
      
      try {
        const renderer = new ChordDiagramRenderer();
        let chordFingering: ChordFingering | null = null;

        if (useRealService) {
          // Use the real chord mapping service
          const mappingService = new ChordMappingService();
          chordFingering = mappingService.getChordFingering(chordSymbol);
          
          if (!chordFingering) {
            setError(`No fingering found for chord: ${chordSymbol}`);
            setLoading(false);
            return;
          }
        } else {
          // Use provided fingering or sample data
          chordFingering = fingering || sampleChords[chordSymbol];
          
          if (!chordFingering) {
            setError(`No sample fingering available for chord: ${chordSymbol}`);
            setLoading(false);
            return;
          }
        }

        const result = await renderer.renderChordDiagram(chordSymbol, chordFingering, options);
        
        if (result.error) {
          setError(result.error);
        } else {
          setSvgContent(result.svg);
          setFromCache(result.fromCache);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to render chord diagram');
      } finally {
        setLoading(false);
      }
    };

    renderDiagram();
  }, [chordSymbol, fingering, options, useRealService]);

  if (loading) {
    return (
      <div className="flex items-center justify-center w-32 h-40 border-2 border-dashed border-gray-300 rounded">
        <span className="text-gray-500">Loading...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center w-32 h-40 border-2 border-red-300 rounded bg-red-50">
        <span className="text-red-600 text-sm text-center px-2">{error}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center space-y-2">
      <div 
        dangerouslySetInnerHTML={{ __html: svgContent }}
        className="border rounded shadow-sm"
      />
      <div className="text-sm text-gray-600 text-center">
        <div className="font-medium">{chordSymbol}</div>
        {fromCache && <div className="text-xs text-blue-600">From cache</div>}
      </div>
    </div>
  );
};

const meta: Meta<typeof ChordDiagramDisplay> = {
  title: 'Utils/ChordDiagramRenderer',
  component: ChordDiagramDisplay,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'A service for rendering guitar chord diagrams using the SVGuitar library. Supports caching, error handling, and customizable styling options.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    chordSymbol: {
      control: 'text',
      description: 'The chord symbol to render (e.g., "C", "Am", "G7")',
    },
    useRealService: {
      control: 'boolean',
      description: 'Use the real ChordMappingService instead of sample data',
    },
    options: {
      control: 'object',
      description: 'SVGuitar rendering options',
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const BasicChords: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-6">
      <ChordDiagramDisplay chordSymbol="C" />
      <ChordDiagramDisplay chordSymbol="G" />
      <ChordDiagramDisplay chordSymbol="Am" />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Basic open chords commonly used in guitar playing.',
      },
    },
  },
};

export const BarreChords: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-6">
      <ChordDiagramDisplay chordSymbol="F" />
      <ChordDiagramDisplay chordSymbol="Bm" />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Barre chords that require pressing multiple strings with one finger.',
      },
    },
  },
};

export const BmChordExample: Story = {
  render: () => (
    <div className="flex flex-col items-center space-y-4">
      <ChordDiagramDisplay chordSymbol="Bm" />
      <div className="text-sm text-gray-600 max-w-md text-center">
        <p className="font-medium mb-2">B minor (Bm) Chord</p>
        <p>This chord uses a barre technique across the 2nd fret (strings 1-5) with additional fingers on the 3rd and 4th frets. It's a moveable chord shape that can be shifted up and down the neck.</p>
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Dedicated example of the B minor (Bm) chord, demonstrating barre chord technique with detailed fingering information.',
      },
    },
  },
};

export const CustomStyling: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-6">
      <ChordDiagramDisplay 
        chordSymbol="C"
        options={{
          width: 150,
          height: 180,
          colors: {
            background: '#f8fafc',
            fingers: '#ef4444',
            fretboard: '#374151',
            stroke: '#111827',
          }
        }}
      />
      <ChordDiagramDisplay 
        chordSymbol="G"
        options={{
          width: 100,
          height: 120,
          colors: {
            background: '#1f2937',
            fingers: '#10b981',
            fretboard: '#6b7280',
            stroke: '#ffffff',
            text: '#ffffff',
          }
        }}
      />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Examples of custom styling options including colors and sizing.',
      },
    },
  },
};

export const SingleChord: Story = {
  args: {
    chordSymbol: 'C',
    useRealService: false,
  },
  parameters: {
    docs: {
      description: {
        story: 'Interactive single chord diagram. Change the chord symbol to see different diagrams.',
      },
    },
  },
};

export const WithRealService: Story = {
  args: {
    chordSymbol: 'C',
    useRealService: true,
  },
  parameters: {
    docs: {
      description: {
        story: 'Uses the real ChordMappingService to fetch chord fingerings. Try different chord symbols like "Cmaj7", "D7", "Em7".',
      },
    },
  },
};

export const ErrorHandling: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-6">
      <ChordDiagramDisplay chordSymbol="UnknownChord" />
      <ChordDiagramDisplay chordSymbol="XYZ123" useRealService={true} />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Examples of error handling when chord symbols are not found.',
      },
    },
  },
};

export const DifferentSizes: Story = {
  render: () => (
    <div className="flex items-end space-x-6">
      <ChordDiagramDisplay 
        chordSymbol="C"
        options={{ width: 80, height: 100 }}
      />
      <ChordDiagramDisplay 
        chordSymbol="C"
        options={{ width: 120, height: 140 }}
      />
      <ChordDiagramDisplay 
        chordSymbol="C"
        options={{ width: 160, height: 180 }}
      />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Different sizes of the same chord diagram.',
      },
    },
  },
};

export const BmChord: Story = {
  render: () => (
    <div className="flex justify-center">
      <ChordDiagramDisplay chordSymbol="Bm" />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'The B minor chord - a challenging barre chord that requires pressing the index finger across multiple strings at the 2nd fret. This chord is essential for many songs and demonstrates the barre technique where one finger covers multiple strings.',
      },
    },
  },
};
