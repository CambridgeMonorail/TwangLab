import { BassLesson } from './BassLesson';
import { BassMidi } from './BassMidi';
import { useChartReplacement } from './useChartReplacement';
import { PracticeDemo } from './PracticeDemo';
import { FC, ChangeEvent, useEffect, useRef, useState } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { Button } from '@chord-overlay-maker/ui';
import { decodeChart } from '../utils/validation';
import { listSavedSongs, saveSongAnalysis, type SavedSong } from '../utils/songLibrary';
import { toast } from 'sonner';
import { requestAnalysis } from '../utils/requestAnalysis';

export const SetupView: FC = () => {
  const { state, setVideoUrl, importChart, setActiveTab, openSavedSong, applyAnalysis } = useChordMaker();
  const { requestReplacement, dialog } = useChartReplacement();
  const libraryRead = useRef<AbortController | null>(null);
  const [savedSongs, setSavedSongs] = useState<SavedSong[]>([]);
  const [libraryError, setLibraryError] = useState('');
  const [chartError, setChartError] = useState('');
  const chartReader = useRef<FileReader | null>(null);
  const analysisRequest = useRef<AbortController | null>(null);
  const [analysisStatus, setAnalysisStatus] = useState('');
  const [isAnalysing, setIsAnalysing] = useState(false);
  const canAnalyse = /\.(mp4|mp3|wav|flac|ogg)$/i.test(state.sourceFile?.name ?? '');

  useEffect(() => () => {
    libraryRead.current?.abort();
    analysisRequest.current?.abort();
    chartReader.current?.abort();
  }, []);

  useEffect(() => {
    let active = true;
    listSavedSongs().then(
      ({ songs, warnings }) => {
        if (!active) return;
        setSavedSongs(songs);
        setLibraryError(warnings.join(' '));
      },
      () => { if (active) setLibraryError('The local song library is unavailable in this browser.'); },
    );
    return () => { active = false; };
  }, []);

  const cancelPendingInput = () => {
    chartReader.current?.abort();
    chartReader.current = null;
    setChartError('');
    libraryRead.current?.abort();
    analysisRequest.current?.abort();
    analysisRequest.current = null;
    setIsAnalysing(false);
    setAnalysisStatus('');
  };

  const analyseAudio = async () => {
    const { sourceFile: file, songId } = state;
    if (!file || !songId || analysisRequest.current) return;
    cancelPendingInput();
    const controller = new AbortController();
    const { signal } = controller;
    analysisRequest.current = controller;
    setIsAnalysing(true);
    setAnalysisStatus('Uploading recording…');

    const timeout = setTimeout(() => {
      if (signal.aborted) return;
      controller.abort();
      setAnalysisStatus('Analysis took too long. Try a shorter recording.');
    }, 11 * 60 * 1000);

    try {
      const { chart, beats } = await requestAnalysis(file, signal, setAnalysisStatus);
      clearTimeout(timeout);
      if (signal.aborted) return;
      try {
        await saveSongAnalysis(songId, file, chart, beats);
      } catch {
        if (signal.aborted) return;
        toast.error('Could not save to the local library. Export the chart to keep it.');
      }
      if (!signal.aborted) applyAnalysis(songId, chart, beats);
    } catch (error) {
      if (!signal.aborted) {
        setAnalysisStatus(error instanceof Error && error.name !== 'TypeError'
          ? error.message
          : 'Could not reach the analysis workstation. You can still play the file or import a chart.');
      }
    } finally {
      clearTimeout(timeout);
      if (analysisRequest.current === controller) {
        analysisRequest.current = null;
        setIsAnalysing(false);
      }
    }
  };

  const replaceMedia = (file: File, song?: SavedSong) => {
    requestReplacement(() => {
      try {
        const url = URL.createObjectURL(file);
        if (song) openSavedSong(url, song);
        else setVideoUrl(url, file);
        if (state.videoUrl?.startsWith('blob:')) URL.revokeObjectURL(state.videoUrl);
      } catch {
        setLibraryError('Could not open the recording. Please try again.');
      }
    });
  };

  const reopenSong = async (id: string) => {
    cancelPendingInput();
    const read = new AbortController();
    libraryRead.current = read;
    try {
      // The displayed list may predate a commit. Wait for queued writes and
      // validate the fresh record before offering to discard anything.
      const { songs, warnings } = await listSavedSongs();
      if (read.signal.aborted) return;
      setSavedSongs(songs);
      const song = songs.find(entry => entry.id === id);
      setLibraryError(song ? warnings.join(' ') : 'That recording is no longer available.');
      if (song) replaceMedia(song.media, song);
    } catch {
      if (!read.signal.aborted) setLibraryError('Could not refresh the song library. Please try again.');
    }
  };

  const handleVideoFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    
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
    
    if (state.sourceFile) cancelPendingInput();
    else libraryRead.current?.abort();
    replaceMedia(file);
  };

  const handleChordDataFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    
    // VALIDATION: Only accept JSON files for chord data
    const isJsonFile = /\.json$/i.test(file.name) || file.type === 'application/json';
    if (!isJsonFile) {
      setChartError('Choose audio under Song File. Chord Data accepts .json charts.');
      return;
    }
    
    cancelPendingInput();
    const reader = new FileReader();
    chartReader.current = reader;
    reader.onload = (e) => {
      if (chartReader.current !== reader) return;
      const content = e.target?.result;
      if (typeof content !== 'string' || !content) {
        setChartError('Could not read the chord chart.');
        return;
      }
      try {
        const result = decodeChart(JSON.parse(content));
        requestReplacement(() => importChart(result));
      } catch (error) {
        console.error('Error parsing chord data:', error);
        setChartError(`Could not import the chord chart. ${error instanceof Error ? error.message : ''}`);
      }
    };
    reader.onerror = () => {
      if (chartReader.current !== reader) return;
      setChartError('Could not read the chord chart.');
    };
    reader.readAsText(file);
  };

  const songLibrary = (
    <section aria-label="Song library" className="space-y-3">
        <h3 className="text-xl font-display font-bold">Song library</h3>
        {libraryError && <p role="status">{libraryError}</p>}
        {!libraryError && savedSongs.length === 0 && (
          <p className="text-sm text-muted-foreground">Analysed songs and saved edits appear here.</p>
        )}
        <ul className="flex flex-wrap gap-2">
          {savedSongs.map(song => (
            <li key={song.id} className="min-w-0 max-w-full">
              <Button type="button" variant="outline" className="h-auto min-h-9 max-w-full whitespace-normal text-left break-all" onClick={() => reopenSong(song.id)}>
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
      className="twang-panel rounded-2xl space-y-6 min-w-0 max-sm:p-4"
    >
      <div>
        <h2 className="text-2xl font-display font-bold text-foreground mb-2">
          Set up your song
        </h2>
        <p className="text-muted-foreground max-w-prose">
          Upload a song to play it. Add a chord chart to follow the chords in sync.
        </p>
      </div>

      {dialog}
      <PracticeDemo />

      {(savedSongs.length > 0 || libraryError) && songLibrary}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Song File Input */}
        <div className="space-y-3 flex min-w-0 flex-col" data-testid="song-file-section">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 shrink-0 bg-brand-gold/10 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-brand-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <label htmlFor="video-input" className="text-xl font-display font-bold text-foreground">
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
            <div className="twang-upload-card rounded-xl flex-1 break-words max-sm:p-4">
              <div>
                <div className="mb-3">
                  <svg className="mx-auto h-8 w-8 text-muted-foreground group-hover:text-brand-gold transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <p className="font-sans font-semibold text-foreground mb-2 text-base [overflow-wrap:anywhere]">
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
            <div className="w-10 h-10 shrink-0 bg-brand-gold/10 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-brand-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
            </div>
            <label htmlFor="chord-input" className="text-xl font-display font-bold text-foreground">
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
            <div className="twang-upload-card rounded-xl flex-1 break-words max-sm:p-4">
              <div>
                <div className="mb-3">
                  <svg className="mx-auto h-8 w-8 text-muted-foreground group-hover:text-brand-gold transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <p className="font-sans font-semibold text-foreground mb-2 text-base [overflow-wrap:anywhere]">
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

      {state.sourceFile && state.videoUrl && state.study && state.study.instrument !== 'bass' &&
        <BassLesson key={'lesson-' + state.videoUrl} study={state.study} url={state.videoUrl} source={state.sourceFile}
          onSaved={song => setSavedSongs(current => [song, ...current])}/>}
      {state.sourceFile && state.videoUrl && <BassMidi key={state.videoUrl} recording={state.sourceFile} url={state.videoUrl}/>}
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
