import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { VideoContainer } from './VideoContainer';
import { InfoBox } from './InfoBox';
import { PlaybackControls } from './PlaybackControls';
import { PracticeLoopControls } from './PracticeLoopControls';
import { PracticeFretboard } from './PracticeFretboard';
import { useChordMaker } from '../context/ChordMakerContext';

type PlaybackViewProps = {
  presenting: boolean;
  onPresentingChange: (presenting: boolean) => void;
};

export function PlaybackView({ presenting, onPresentingChange }: PlaybackViewProps) {
  const { state, setActiveTab, setIsPlaying, seekTo } = useChordMaker();
  const [showTitle, setShowTitle] = useState(true);
  const recordingFrame = useRef<HTMLDivElement>(null);
  const entryButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (presenting) {
      recordingFrame.current?.focus({ preventScroll: true });
      restoreFocus.current = true;
    } else if (restoreFocus.current) {
      entryButton.current?.focus({ preventScroll: true });
      restoreFocus.current = false;
    }
  }, [presenting]);

  const handleRecordingKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        onPresentingChange(false);
        break;
      case ' ': {
        event.preventDefault();
        const media = event.currentTarget.querySelector<HTMLMediaElement>('video, audio');
        if (event.repeat || !media) break;
        // Start playback within the key gesture so browser autoplay rules allow audio.
        if (media.paused) {
          void media.play().catch(error => {
            if (error instanceof DOMException && error.name === 'AbortError') return;
            setIsPlaying(false);
          });
        } else {
          media.pause();
        }
        break;
      }
      case 'ArrowLeft':
      case 'ArrowRight': {
        event.preventDefault();
        if (!state.duration) break;
        const media = event.currentTarget.querySelector<HTMLMediaElement>('video, audio');
        const time = state.seekRequest?.time ?? media?.currentTime ?? state.currentTime;
        const step = event.key === 'ArrowLeft' ? -1 : 1;
        seekTo(Math.max(0, Math.min(state.duration, time + step)));
        break;
      }
    }
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      <PracticeFretboard enabled={!presenting && state.chords.length > 0}>
        {(overlay, navigatorVisible) => (
          <>
            <div
              ref={recordingFrame}
              data-testid={presenting ? 'tutorial-recording-view' : undefined}
              role={presenting ? 'region' : undefined}
              aria-label={presenting ? 'Tutorial recording view' : undefined}
              aria-describedby={presenting ? 'recording-shortcuts' : undefined}
              tabIndex={presenting ? 0 : undefined}
              onKeyDown={presenting ? handleRecordingKey : undefined}
              className={presenting ? 'fixed inset-0 z-50 !m-0 grid place-items-center bg-black outline-none' : 'w-full'}
            >
              <VideoContainer presenting={presenting} showTitle={showTitle} showInfo={false} topOverlay={overlay} navigatorVisible={navigatorVisible} />
            </div>
            {!presenting && <PlaybackControls className={overlay ? 'practice-landscape-transport' : undefined} />}
          </>
        )}
      </PracticeFretboard>
      {!presenting && (
        <>
          <PracticeLoopControls />
          <div className="flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <InfoBox className="!mb-0" />
            <button type="button" onClick={() => setActiveTab('setup')}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
              Change files
            </button>
          </div>
        </>
      )}
      {state.videoUrl && state.chords.length > 0 && (
        <section hidden={presenting} aria-label="Tutorial recording view" className="w-full rounded-lg border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={showTitle} onChange={event => setShowTitle(event.target.checked)} />
              Show song title
            </label>
            <button
              ref={entryButton}
              type="button"
              onClick={() => onPresentingChange(true)}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Open tutorial recording view
            </button>
          </div>
          <p className="mt-2 text-sm text-muted-foreground" id="recording-shortcuts">
            Space to play or pause. Left and right arrows seek one second. Esc returns to Playback.
          </p>
        </section>
      )}
    </div>
  );
}
