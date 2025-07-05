import { useMemo, useState, useEffect } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { ChordMappingService, type ChordFingering, ChordDiagramRenderer } from '@chord-overlay-maker/utils';

export function DebugView() {
  const { state } = useChordMaker();
  const { chords } = state;
  const [svgData, setSvgData] = useState<Map<string, string>>(new Map());

  const debugData = useMemo(() => {
    const service = new ChordMappingService();
    
    // Get unique chord names
    const uniqueChords = Array.from(new Set(chords.map(c => c.name)));
    
    console.log('🔍 DebugView: Processing chords:', uniqueChords);
    
    // Get a representative sample (max 20 chords)
    const sampleChords = uniqueChords.slice(0, 20);
    
    return sampleChords.map(chordName => {
      const firstOccurrence = chords.find(c => c.name === chordName);
      const normalized = service['normalizeChordSymbol'](chordName); // Access private method for debugging
      let fingering = null;
      let error = undefined;
      
      try {
        fingering = service.getChordFingering(chordName);
        console.log(`🎸 Chord ${chordName} -> fingering:`, fingering);
      } catch (err) {
        error = err instanceof Error ? err.message : 'Unknown error';
        console.error(`❌ Error processing chord ${chordName}:`, err);
      }
      
      return {
        name: chordName,
        time: firstOccurrence?.time || 0,
        fingering,
        error,
        normalized
      };
    });
  }, [chords]);

  // Async function to render SVG for a chord
  const renderChordSvg = async (chordName: string, fingering: ChordFingering): Promise<string | null> => {
    try {
      const renderer = new ChordDiagramRenderer();
      // Use larger size for debug view to make details more visible
      const debugOptions = {
        width: 200,
        height: 240,
        fonts: { size: 14 }
      };
      const diagramResult = await renderer.renderChordDiagram(chordName, fingering, debugOptions);
      console.log(`🖼️ Chord ${chordName} -> SVG rendered:`, {
        success: !!diagramResult.svg,
        fromCache: diagramResult.fromCache,
        error: diagramResult.error
      });
      return diagramResult.svg;
    } catch (err) {
      console.warn(`❌ SVG rendering failed for ${chordName}:`, err);
      return null;
    }
  };

  // Effect to render SVGs for chords with fingering data
  useEffect(() => {
    const renderSvgs = async () => {
      const newSvgData = new Map<string, string>();
      
      for (const chord of debugData) {
        if (chord.fingering && !chord.error) {
          const svg = await renderChordSvg(chord.name, chord.fingering);
          if (svg) {
            newSvgData.set(chord.name, svg);
          }
        }
      }
      
      setSvgData(newSvgData);
    };

    if (debugData.length > 0) {
      renderSvgs().catch(err => {
        console.error('Failed to render SVGs:', err);
      });
    }
  }, [debugData]);

  const stats = useMemo(() => {
    const total = debugData.length;
    const successful = debugData.filter(d => d.fingering && !d.error).length;
    const failed = debugData.filter(d => !d.fingering || d.error).length;
    const svgRendered = svgData.size;
    const uniqueNames = new Set(chords.map(c => c.name)).size;
    const totalChordInstances = chords.length;
    
    return {
      total,
      successful,
      failed,
      svgRendered,
      successRate: total > 0 ? ((successful / total) * 100).toFixed(1) : '0',
      svgRate: successful > 0 ? ((svgRendered / successful) * 100).toFixed(1) : '0',
      uniqueNames,
      totalChordInstances
    };
  }, [debugData, chords, svgData]);

  return (
    <div className="p-6 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">
          <span role="img" aria-label="magnifying glass">🔍</span> Chord Mapping Debug View
        </h1>
        <p className="text-sm text-gray-600 mt-2">
          Temporary debug view to analyze chord construction pipeline
        </p>
      </div>

      {/* Statistics Summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-blue-600">{stats.uniqueNames}</div>
          <div className="text-sm text-blue-800">Unique Chords</div>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-green-600">{stats.successful}</div>
          <div className="text-sm text-green-800">Successful</div>
        </div>
        <div className="bg-red-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
          <div className="text-sm text-red-800">Failed</div>
        </div>
        <div className="bg-purple-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-purple-600">{stats.successRate}%</div>
          <div className="text-sm text-purple-800">Success Rate</div>
        </div>
        <div className="bg-indigo-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-indigo-600">{stats.svgRendered}</div>
          <div className="text-sm text-indigo-800">SVGs Rendered</div>
        </div>
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-gray-600">{stats.totalChordInstances}</div>
          <div className="text-sm text-gray-800">Total Instances</div>
        </div>
        <div className="bg-yellow-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-yellow-600">{stats.svgRate}%</div>
          <div className="text-sm text-yellow-800">SVG Rate</div>
        </div>
      </div>

      {/* Detailed Chord Analysis */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">
          <span role="img" aria-label="guitar">🎸</span> Chord Analysis Results
        </h2>
        
        {debugData.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No chord data available. Load a chord file in the Setup tab first.
          </div>
        ) : (
          <div className="grid gap-4">
            {debugData.map((chord, index) => (
              <div
                key={`${chord.name}-${index}`}
                className={`p-4 rounded-lg border-2 ${
                  chord.error
                    ? 'border-red-200 bg-red-50'
                    : chord.fingering
                    ? 'border-green-200 bg-green-50'
                    : 'border-yellow-200 bg-yellow-50'
                }`}
              >
                <div className="flex flex-wrap items-center gap-4 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold">{chord.name}</span>
                    {chord.normalized !== chord.name && (
                      <span className="text-sm text-gray-600">→ {chord.normalized}</span>
                    )}
                  </div>
                  <div className="text-sm text-gray-500">
                    First at: {chord.time.toFixed(1)}s
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    chord.error
                      ? 'bg-red-100 text-red-800'
                      : chord.fingering
                      ? 'bg-green-100 text-green-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {chord.error ? 'ERROR' : chord.fingering ? 'SUCCESS' : 'NO RESULT'}
                  </div>
                </div>

                {chord.error && (
                  <div className="text-sm text-red-700 mb-2">
                    <span className="font-medium">Error:</span> {chord.error}
                  </div>
                )}

                {chord.fingering && (
                  <div className="space-y-3">
                    {/* SVG Diagram */}
                    {svgData.has(chord.name) && (
                      <div className="flex items-start gap-4">
                        <div className="flex-shrink-0">
                          <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
                            <div 
                              dangerouslySetInnerHTML={{ __html: svgData.get(chord.name) || '' }}
                              className="w-[200px] h-[240px]"
                            />
                          </div>
                          <div className="text-xs text-center text-gray-500 mt-2">
                            200x240px - Debug Size
                          </div>
                        </div>
                        <div className="text-xs text-green-700 flex-1 pt-2">
                          <span role="img" aria-label="checkmark">✅</span> SVG diagram rendered successfully
                          <div className="mt-2 text-gray-600">
                            Larger size for debug visibility. Production size is 120x140px.
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Show loading state for SVG */}
                    {chord.fingering && !svgData.has(chord.name) && (
                      <div className="flex items-center gap-2">
                        <div className="w-[200px] h-[240px] bg-gray-100 border border-gray-200 rounded flex items-center justify-center">
                          <div className="text-sm text-gray-500">Rendering large diagram...</div>
                        </div>
                        <div className="text-xs text-gray-600">
                          <span role="img" aria-label="hourglass">⏳</span> Generating 200x240px SVG diagram for better visibility...
                        </div>
                      </div>
                    )}

                    {/* Fingering Data */}
                    <div className="space-y-2">
                      <div className="text-sm">
                        <span className="font-medium">Fingers:</span>
                        <code className="ml-2 bg-white px-2 py-1 rounded text-xs">
                          {JSON.stringify(chord.fingering.fingers || [])}
                        </code>
                      </div>
                      
                      {chord.fingering.barres && chord.fingering.barres.length > 0 && (
                        <div className="text-sm">
                          <span className="font-medium">Barres:</span>
                          <code className="ml-2 bg-white px-2 py-1 rounded text-xs">
                            {JSON.stringify(chord.fingering.barres)}
                          </code>
                        </div>
                      )}
                      
                      {chord.fingering.position && (
                        <div className="text-sm">
                          <span className="font-medium">Position:</span>
                          <span className="ml-2">{chord.fingering.position}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {!chord.fingering && !chord.error && (
                  <div className="text-sm text-yellow-700">
                    No fingering data found for this chord.
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Console Log Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-2">
          <div className="text-blue-600">
            <span role="img" aria-label="information">ℹ️</span>
          </div>
          <div className="text-sm text-blue-800">
            <div className="font-medium">Debug Information</div>
            <div className="mt-1">
              Detailed chord mapping logs are available in the browser console. 
              Open Developer Tools (F12) to see the complete chord processing pipeline.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
