
import { FC, useMemo, useEffect } from 'react';
import { useChordMaker } from '../../context/ChordMakerContext';
import { ChordLibraryService } from '@chord-overlay-maker/utils';
import { SongInfoBar } from './SongInfoBar';
import { ChordStatsBar } from './ChordStatsBar';
import { ChordGrid } from './ChordGrid';
import { APP_NAME } from '../../constants';

export const ChordsPage: FC = () => {
  const { state, seekTo, setActiveTab } = useChordMaker();
  const { chords, metadata } = state;

  // Set page title
  useEffect(() => {
    const title = metadata?.songName 
      ? `${metadata.songName} — Chords`
      : 'Chords';
    document.title = title;
    
    // Cleanup: reset title when component unmounts
    return () => {
      document.title = APP_NAME;
    };
  }, [metadata?.songName]);

  const chordData = useMemo(() => {
    const service = new ChordLibraryService();
    const uniqueChords = service.getUniqueChords(chords);
    const totalChanges = service.getTotalChanges(chords);
    return { uniqueChords, totalChanges };
  }, [chords]);

  const handleSeek = (time: number) => {
    seekTo(time);
    setActiveTab('playback');
  };

  return (
    <div className="space-y-5 sm:p-4">
      {/* Header */}
      <div className="border-b border-border pb-4">
        <h2 className="text-2xl font-bold text-foreground font-display">
          Chords
        </h2>
        <p className="text-sm text-muted-foreground mt-2 font-sans">
          {state.videoUrl && chords.length > 0 ? 'Find a chord shape or seek to its first appearance.' : 'Browse the chord shapes in your chart.'}
        </p>
      </div>

      {/* Song Info Bar (conditional) */}
      {metadata && (
        <SongInfoBar metadata={metadata} />
      )}

      {chords.length === 0 && (
        <button type="button" className="min-h-9 rounded text-primary underline focus-visible:ring-2"
          onClick={() => setActiveTab('setup')}>
          Go to Setup
        </button>
      )}

      {/* Chord Stats */}
      <ChordStatsBar 
        uniqueChordsCount={chordData.uniqueChords.length}
        totalChordChanges={chordData.totalChanges}
      />

      {/* Chord Grid */}
      <div className="space-y-4">
        <h3 className="text-xl font-semibold text-foreground font-display">
          All chords
        </h3>
        <ChordGrid 
          chords={chordData.uniqueChords}
          onSeek={state.videoUrl ? handleSeek : undefined}
        />
      </div>

    </div>
  );
};
