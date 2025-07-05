
import { FC, useState, useEffect } from 'react';
import { ChordInfo, ChordLibraryService } from '@chord-overlay-maker/utils';

export type ChordCardProps = {
  chord: ChordInfo;
  onSeek: (time: number) => void;
};

export const ChordCard: FC<ChordCardProps> = ({ chord, onSeek }) => {
  const [svgDiagram, setSvgDiagram] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDiagram = async () => {
      setIsLoading(true);
      const service = new ChordLibraryService();
      const svg = await service.renderChordDiagram(chord.name);
      setSvgDiagram(svg);
      setIsLoading(false);
    };

    loadDiagram().catch(err => {
      console.error(`Failed to load diagram for ${chord.name}:`, err);
      setIsLoading(false);
    });
  }, [chord.name]);

  const handleClick = () => {
    onSeek(chord.firstSeenSec);
  };

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div 
      className="rounded-xl shadow-sm bg-card p-4 cursor-pointer hover:shadow-md transition-shadow"
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      {/* Header */}
      <div className="text-xl font-bold mb-3 text-center text-foreground font-display">
        {chord.name}
      </div>

      {/* Diagram */}
      <div className="flex justify-center mb-3">
        {isLoading ? (
          <div className="w-[120px] h-[140px] bg-muted border border-border rounded flex items-center justify-center">
            <div className="text-xs text-muted-foreground font-sans">Loading...</div>
          </div>
        ) : svgDiagram ? (
          <div 
            dangerouslySetInnerHTML={{ __html: svgDiagram }}
            className="w-[120px] h-[140px]"
          />
        ) : (
          <div className="w-[120px] h-[140px] bg-muted border border-border rounded flex items-center justify-center">
            <div className="text-xs text-muted-foreground text-center font-sans">
              No diagram<br />available
            </div>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="text-sm text-muted-foreground text-center font-sans">
        First at {formatTime(chord.firstSeenSec)} • ×{chord.occurrences}
      </div>
    </div>
  );
};
