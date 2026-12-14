import { FC, ChangeEvent, useEffect, useRef, useState } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { Button } from '@chord-overlay-maker/ui';
import { Chord, SongMetadata } from '../types';
import { listSavedSongs, preferredSongChart, saveSongAnalysis, type SavedSong } from '../utils/songLibrary';
import { toast } from 'sonner';
import { readBeatTimes } from '../utils/beatLoop';

async function readAnalysisResponse(response: Response) {
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The analysis workstation is unavailable. You can still play the file or import a chart.');
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Chord analysis failed.');
  return data;
}

export const SetupView: FC = () => {
  const { state, setVideoUrl, setChords, setMetadata, setActiveTab, openSavedSong, applyAnalysis } = useChordMaker();
  const [savedSongs, setSavedSongs] = useState<SavedSong[]>([]);
  const [libraryError, setLibraryError] = useState('');
  const [chartError, setChartError] = useState('');
  const analysisRequest = useRef<AbortController | null>(null);
  const [analysisStatus, setAnalysisStatus] = useState('');
  const [isAnalysing, setIsAnalysing] = useState(false);
  const canAnalyse = /\.(mp4|mp3|wav|flac|ogg)$/i.test(state.sourceFile?.name ?? '');

  useEffect(() => () => analysisRequest.current?.abort(), []);

  useEffect(() => {
    let active = true;
    listSavedSongs().then(
      songs => { if (active) setSavedSongs(songs); },
      () => { if (active) setLibraryError('The local song library is unavailable in this browser.'); },
    );
    return () => { active = false; };
  }, []);

  const resetAnalysis = () => {
    analysisRequest.current?.abort();
    analysisRequest.current = null;
    setIsAnalysing(false);
    setAnalysisStatus('');
  };

  const analyseAudio = async () => {
    const { sourceFile: file, songId } = state;
    if (!file || !songId || analysisRequest.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    analysisRequest.current = controller;
    setIsAnalysing(true);
    setAnalysisStatus('Uploading recording…');

    try {
      const response = await fetch('/api/chord-analysis', {
        method: 'POST',
        headers: { 'X-Audio-Filename': encodeURIComponent(file.name) },
        body: file,
        signal,
      });
      const job = await readAnalysisResponse(response);
      if (signal.aborted) return;
      if (typeof job.id !== 'string') throw new Error('The workstation did not return an analysis job.');
      setAnalysisStatus('Waiting for the workstation…');

      const deadline = Date.now() + 11 * 60 * 1000;
      while (!signal.aborted && Date.now() < deadline) {
        const result = await readAnalysisResponse(await fetch(
          `/api/chord-analysis/${encodeURIComponent(job.id)}`, { signal },
        ));
        if (signal.aborted) return;
        if (result.status === 'failed') {
          throw new Error(typeof result.error === 'string' ? result.error : 'Chord analysis failed.');
        }
        if (result.status === 'complete') {
          const chart = parseJsonChordData(JSON.stringify(result.chart));
          const beats = readBeatTimes(result.beats);
          try {
            const saved = await saveSongAnalysis(songId, file, chart, beats);
            if (signal.aborted) return;
            applyAnalysis(songId, preferredSongChart(saved) ?? chart, chart, saved.beats);
          } catch {
            if (signal.aborted) return;
            toast.error('Could not save to the local library. Export the chart to keep it.');
            const currentChart = state.chords.length > 0
              ? { chords: state.chords, metadata: state.metadata ?? undefined }
              : chart;
            applyAnalysis(songId, preferredSongChart({ correction: currentChart, analysis: chart }) ?? currentChart, chart, beats);
          }
          return;
        }
        if (result.status === 'extracting') {
          setAnalysisStatus('Extracting audio on the workstation…');
        } else if (result.status === 'analysing') {
          setAnalysisStatus('Analysing chords on the workstation…');
        } else {
          throw new Error('The workstation returned an unknown job status.');
        }
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      if (!signal.aborted) throw new Error('Analysis took too long. Try a shorter recording.');
    } catch (error) {
      if (!signal.aborted) {
        setAnalysisStatus(error instanceof Error && error.name !== 'TypeError'
          ? error.message
          : 'Could not reach the analysis workstation. You can still play the file or import a chart.');
      }
    } finally {
      if (analysisRequest.current === controller) {
        analysisRequest.current = null;
        setIsAnalysing(false);
      }
    }
  };

  const reopenSong = (song: SavedSong) => {
    resetAnalysis();
    const url = URL.createObjectURL(song.media);
    if (state.videoUrl?.startsWith('blob:')) URL.revokeObjectURL(state.videoUrl);
    openSavedSong(url, song);
  };

  const handleVideoFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    
    console.log('📁 Selected song file:', {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: file.lastModified
    });
    
    // VALIDATION: Check if it's a video or audio file (NOT JSON - that goes in the chord data input)
    const isVideoFile = file.type.startsWith('video/') || /\.(mp4|webm|mov|ogg|avi|mkv)$/i.test(file.name);
    const isAudioFile = file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name);
    
    if (!isVideoFile && !isAudioFile) {
      alert('Please select a valid video or audio file. Supported formats: MP4, WebM, MOV, MP3, WAV, OGG, etc.');
      return;
    }
    
    // Warn about potentially unsupported video formats
    const supportedVideoTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/mov', 'video/quicktime'];
    if (isVideoFile && !supportedVideoTypes.includes(file.type) && file.type !== '') {
      console.warn('⚠️ Video format may not be fully supported:', file.type);
      alert(`Warning: The video format "${file.type}" may not be fully supported. MP4 files work best for compatibility.`);
    }
    
    try {
      // CLEANUP: Remove previous blob URL if it exists
      if (state.videoUrl && state.videoUrl.startsWith('blob:')) {
        console.log('🗑️ Cleaning up previous video blob URL');
        URL.revokeObjectURL(state.videoUrl);
      }
      
      // CREATE: URL for video/audio playback
      const videoUrl = URL.createObjectURL(file);
      console.log('✅ Created song file URL:', videoUrl);
      resetAnalysis();
      setVideoUrl(videoUrl, file);
      
    } catch (error) {
      console.error('❌ Error processing song file:', error);
      alert('Failed to load song file. Please try a different file.');
    }
  };

  const handleChordDataFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    
    // VALIDATION: Only accept JSON files for chord data
    const isJsonFile = /\.json$/i.test(file.name) || file.type === 'application/json';
    if (!isJsonFile) {
      setChartError('Choose audio under Song File. Chord Data accepts .json charts.');
      event.target.value = '';
      return;
    }
    
    setChartError('');
    resetAnalysis();
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (!content) {
        setChartError('Could not read the chord chart.');
        return;
      }
      try {
        const result = parseJsonChordData(content);
        console.log('🎵 Parsed chord data from JSON file:', result);
        setChords(result.chords);
        console.log('📊 Setting metadata from JSON file:', result.metadata);
        setMetadata(result.metadata || null);
      } catch (error) {
        console.error('Error parsing chord data:', error);
        setChartError(`Could not import the chord chart. ${error instanceof Error ? error.message : ''}`);
      }
    };
    reader.onerror = () => {
      setChartError('Could not read the chord chart.');
    };
    reader.readAsText(file);
  };

  const validateMetadata = (metadata: unknown): SongMetadata => {
    if (!metadata || typeof metadata !== 'object') {
      throw new Error('Metadata must be an object');
    }
    const meta = metadata as Record<string, unknown>;
    const validated: SongMetadata = {};
    if (meta.songName !== undefined) {
      if (typeof meta.songName !== 'string') {
        throw new Error('songName must be a string');
      }
      if (meta.songName.length > 100) {
        throw new Error('songName must be 100 characters or less');
      }
      validated.songName = meta.songName;
    }
    if (meta.bandName !== undefined) {
      if (typeof meta.bandName !== 'string') {
        throw new Error('bandName must be a string');
      }
      if (meta.bandName.length > 100) {
        throw new Error('bandName must be 100 characters or less');
      }
      validated.bandName = meta.bandName;
    }
    if (meta.key !== undefined) {
      if (typeof meta.key !== 'string') {
        throw new Error('key must be a string');
      }
      const keyPattern = /^[A-G][#b]?\s*(major|minor|m)?$/i;
      if (!keyPattern.test(meta.key.trim())) {
        throw new Error('key must be a valid musical key (e.g., "C", "Am", "G major")');
      }
      validated.key = meta.key;
    }
    if (meta.bpm !== undefined) {
      if (typeof meta.bpm !== 'number') {
        throw new Error('bpm must be a number');
      }
      if (meta.bpm < 60 || meta.bpm > 200) {
        throw new Error('bpm must be between 60 and 200');
      }
      validated.bpm = meta.bpm;
    }
    if (meta.genre !== undefined) {
      if (typeof meta.genre !== 'string') {
        throw new Error('genre must be a string');
      }
      if (meta.genre.length > 50) {
        throw new Error('genre must be 50 characters or less');
      }
      validated.genre = meta.genre;
    }
    return validated;
  };

  const parseJsonChordData = (content: string): { chords: Chord[]; metadata?: SongMetadata } => {
    try {
      console.log('🔍 Raw file content (first 500 chars):', content.substring(0, 500));
      const jsonData = JSON.parse(content);
      if (Array.isArray(jsonData)) {
        return { chords: parseChordArray(jsonData) };
      }
      if (jsonData && typeof jsonData === 'object') {
        let chords: Chord[];
        let metadata: SongMetadata | undefined;
        if (jsonData.metadata && jsonData.chords) {
          if (!Array.isArray(jsonData.chords)) {
            throw new Error('Enhanced format with metadata must contain a "chords" array');
          }
          console.log('🔍 Raw metadata from JSON:', jsonData.metadata);
          metadata = validateMetadata(jsonData.metadata);
          console.log('✅ Validated metadata:', metadata);
          chords = parseChordArray(jsonData.chords);
        }
        else if (jsonData.chords) {
          if (!Array.isArray(jsonData.chords)) {
            throw new Error('Enhanced format must contain a "chords" array');
          }
          const { chords: chordsArray, ...rootMetadata } = jsonData;
          if (Object.keys(rootMetadata).length > 0) {
            metadata = validateMetadata(rootMetadata);
          }
          chords = parseChordArray(chordsArray);
        }
        else {
          throw new Error('Object format must contain a "chords" property');
        }
        return { chords, metadata };
      }
      throw new Error('JSON file must contain either an array of chord objects or an object with "chords" property');
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error('Invalid JSON format. Please check your file syntax.');
      }
      throw error;
    }
  };

  const parseChordArray = (chordArray: unknown[]): Chord[] => {
    const chords: Chord[] = chordArray.map((item, index) => {
      if (typeof item !== 'object' || item === null) {
        throw new Error(`Invalid chord object at index ${index}`);
      }
      const chordItem = item as Record<string, unknown>;
      if (typeof chordItem.name !== 'string' || typeof chordItem.time !== 'number') {
        throw new Error(`Invalid chord format at index ${index}. Expected: {name: string, time: number}`);
      }
      return {
        name: chordItem.name,
        time: chordItem.time
      };
    });
    return chords.sort((a, b) => a.time - b.time);
  };

  const songLibrary = (
    <section aria-label="Song library" className="space-y-3">
        <h3 className="text-xl font-display font-semibold">Song library</h3>
        {libraryError && <p role="status">{libraryError}</p>}
        {!libraryError && savedSongs.length === 0 && (
          <p className="text-sm text-muted-foreground">Analysed songs and saved edits appear here.</p>
        )}
        <ul className="flex flex-wrap gap-2">
          {savedSongs.map(song => (
            <li key={song.id} className="min-w-0 max-w-full">
              <Button type="button" variant="outline" className="h-auto min-h-9 max-w-full whitespace-normal text-left break-all" onClick={() => reopenSong(song)}>
                Open {song.correction?.metadata?.songName || song.analysis?.metadata?.songName || song.media.name}
              </Button>
            </li>
          ))}
        </ul>
      </section>
  );

  return (
    <div
      data-testid="file-inputs"
      className="twang-panel rounded-2xl space-y-6 min-w-0"
    >
      <div>
        <h2 className="text-2xl font-display font-bold text-foreground mb-2">
          Set up your song
        </h2>
        <p className="text-muted-foreground max-w-prose">
          Upload a song to play it. Add a chord chart to follow the chords in sync.
        </p>
      </div>

      {(savedSongs.length > 0 || libraryError) && songLibrary}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Song File Input */}
        <div className="space-y-3 flex min-w-0 flex-col" data-testid="song-file-section">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-neon-magenta rounded-xl flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-off-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <label htmlFor="video-input" className="text-xl font-display font-semibold text-foreground">
              Song File (Audio/Video)
            </label>
          </div>

          <div className="relative group flex-1 flex flex-col">
            <input
              id="video-input"
              data-testid="song-file-input"
              type="file"
              accept="video/*,.mp4,.webm,.mov,.avi,.mkv,audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"
              onChange={handleVideoFileChange}
              aria-describedby="song-file-hint"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="twang-upload-card rounded-xl flex-1 break-words">
              <div>
                <div className="mb-3">
                  <svg className="mx-auto h-8 w-8 text-muted-foreground group-hover:text-neon-magenta transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <p className="text-muted-foreground font-display font-medium mb-2 text-lg">
                  {state.videoUrl ? state.sourceFile?.name ?? 'Song file loaded' : 'Choose a recording'}
                </p>
                <p id="song-file-hint" className="text-sm text-muted-foreground">
                  MP4, WebM, MOV videos or MP3, WAV, FLAC or OGG audio files
                </p>
              </div>
            </div>
          </div>

          {canAnalyse && (
            <div className="space-y-2">
              <Button type="button" onClick={analyseAudio} disabled={isAnalysing}>
                {state.chords.length ? 'Analyse again' : 'Analyse chords'}
              </Button>
              {analysisStatus && <p role="status">{analysisStatus}</p>}
            </div>
          )}

        </div>
        {/* Chord Data Input */}
        <div className="space-y-3 flex min-w-0 flex-col" data-testid="chord-data-section">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-neon-magenta rounded-xl flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-off-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
            </div>
            <label htmlFor="chord-input" className="text-xl font-display font-semibold text-foreground">
              Chord Data (Optional)
            </label>
          </div>

          <div className="relative group flex-1 flex flex-col">
            <input
              id="chord-input"
              data-testid="chord-data-input"
              type="file"
              accept=".json,application/json"
              onChange={handleChordDataFileChange}
              aria-describedby={chartError ? "chord-file-hint chord-file-error" : "chord-file-hint"}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="twang-upload-card rounded-xl flex-1 break-words">
              <div>
                <div className="mb-3">
                  <svg className="mx-auto h-8 w-8 text-muted-foreground group-hover:text-neon-magenta transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <p className="text-muted-foreground font-display font-medium mb-2 text-lg">
                  {state.chords.length > 0 ? `${state.chords.length} chord${state.chords.length === 1 ? '' : 's'} loaded` : 'Upload a chord chart'}
                </p>
                <p id="chord-file-hint" className="text-sm text-muted-foreground">
                  JSON file with chord timing data and optional metadata
                </p>
              </div>
            </div>
          </div>

          {chartError && <p id="chord-file-error" role="alert" className="text-destructive">{chartError}</p>}

        </div>
      </div>

      {/* Start Playing Button with new branding */}
      {state.videoUrl && (
        <div className="text-center pt-6 border-t border-border">
          <Button
            onClick={() => setActiveTab('playback')}
            variant="twang"
            size="xl"
            className="mb-3"
          >
            Open playback
          </Button>
        </div>
      )}
      {savedSongs.length === 0 && !libraryError && songLibrary}
    </div>
  );
};
