
import { FC, useMemo, useEffect } from 'react';
import { useChordMaker } from '../../context/ChordMakerContext';
import { ChordLibraryService } from '@chord-overlay-maker/utils';
import { SongInfoBar } from './SongInfoBar';
import { ChordStatsBar } from './ChordStatsBar';
import { ChordGrid } from './ChordGrid';
import { APP_NAME } from '../../constants';

export const ChordsPage: FC = () => {
  const { state, setCurrentTime } = useChordMaker();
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
    const songMetadata = service.getMetadata();

    return {
      uniqueChords,
      totalChanges,
      songMetadata
    };
  }, [chords]);

  const handleSeek = (time: number) => {
    setCurrentTime(time);
    // Note: In a real implementation, this would also seek the video player
    // For now, we just update the currentTime in state
  };

  const heroText = metadata?.songName
    ? `All chords detected in **${metadata.songName}**. Click a chord to jump to its first appearance.`
    : "All chords detected in your recording. Click a chord to jump to its first appearance.";

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">
          <span role="img" aria-label="guitar">🎸</span> Chords
        </h1>
        <p className="text-sm text-gray-600 mt-2">
          {heroText.replace(/\*\*/g, '')} {/* Simple text formatting removal */}
        </p>
      </div>

      {/* Song Info Bar (conditional) */}
      {chordData.songMetadata && (
        <SongInfoBar metadata={chordData.songMetadata} />
      )}

      {/* Chord Stats */}
      <ChordStatsBar 
        uniqueChordsCount={chordData.uniqueChords.length}
        totalChordChanges={chordData.totalChanges}
      />

      {/* Chord Grid */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">
          <span role="img" aria-label="musical notes">🎼</span> All Chords
        </h2>
        <ChordGrid 
          chords={chordData.uniqueChords}
          onSeek={handleSeek}
        />
      </div>

      {/* Dev-only debug information */}
      {process.env.NODE_ENV === 'development' && (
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
      )}
    </div>
  );
};
