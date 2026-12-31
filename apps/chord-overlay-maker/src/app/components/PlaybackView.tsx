import { BassTrackEditor } from './BassTrackEditor';
import type { SongStudy } from '../types/data';
import { PracticeMixControls, usePracticeMix } from './PracticeMixControls';
import { buildTurnaround, variations, type Variation } from '../utils/turnaround';
import { useMemo, useEffect, useRef, useState, type KeyboardEvent } from 'react';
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
  const { state, clock, setActiveTab, setIsPlaying, seekTo } = useChordMaker();
  const controls = usePracticeMix();
  const [showTitle, setShowTitle] = useState(true);
  const [media, setMedia] = useState<HTMLMediaElement | null>(null);
  const [withTab, setWithTab] = useState(false);
  const [studying, setStudying] = useState(false);
  const [preview, setPreview] = useState<SongStudy>();
  const study = preview ? (preview.notes.length ? preview : undefined) : studying ? state.study : undefined;
  const [learning, setLearning] = useState(false);
  const [variation, setVariation] = useState<Variation>('Picked');
  const available = useMemo(() => buildTurnaround(state.chords, state.duration, state.beats, variation),
    [state.chords, state.duration, state.beats, variation]);
  const lesson = learning ? available : undefined;
  // Preserve the media element and clock without reserving an empty video stage.
  const audioOnly = media?.tagName === 'AUDIO' && !presenting && !study && !state.chords.length;
  const recordingFrame = useRef<HTMLDivElement>(null);
  const tabButton = useRef<HTMLButtonElement>(null);
  const entryButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (presenting) {
      recordingFrame.current?.focus({ preventScroll: true });
      restoreFocus.current = true;
    } else if (restoreFocus.current) {
      (withTab ? tabButton : entryButton).current?.focus({ preventScroll: true });
      restoreFocus.current = false;
    }
  }, [presenting, withTab]);

  const handleRecordingKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        onPresentingChange(false);
        break;
      case ' ': {
        event.preventDefault();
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
        const time = state.seekRequest?.time ?? media?.currentTime ?? clock.read();
        const step = event.key === 'ArrowLeft' ? -1 : 1;
        const range = lesson?.loop;
        seekTo(Math.max(range?.start ?? 0, Math.min(range ? range.end - 0.05 : state.duration, time + step)));
        break;
      }
    }
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      {!presenting && !preview && state.study && !lesson && (
        <div className="flex w-full flex-wrap items-center gap-3 text-sm">
          <button type="button" aria-pressed={!!study} onClick={() => setStudying(!study)}
            className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground">
            {study ? 'Close song study' : 'Play song study'}
          </button>
          <span>Follow the arranged {state.study.instrument ?? 'guitar'} part. Gold notes are targets.</span>
          {study && <label>Jump to
            <select className="ml-2 rounded border bg-background p-2" value=""
              onChange={event => seekTo(Number(event.target.value))}>
              <option disabled value="">Choose a phrase</option>
              {study.sections.map(section => <option value={section.time} key={section.time}>{section.cue}</option>)}
            </select>
          </label>}
        </div>
      )}
      {!presenting && !preview && available && !study && (
        <div className="flex w-full flex-wrap items-center gap-3 text-sm">
          <button type="button" className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground"
            onClick={() => {
              media?.pause();
              if (!lesson) seekTo(available.loop.start);
              setLearning(!lesson);
            }}>
            {lesson ? 'Return to my practice settings' : 'Learn the A minor turnaround'}
          </button>
          {lesson && <label>Variation
            <select className="ml-2 rounded border bg-background p-2" value={variation}
              onChange={event => {
                media?.pause();
                setVariation(event.target.value as Variation);
                seekTo(lesson.loop.start);
              }}>
              {variations.map(name => <option key={name}>{name}</option>)}
            </select>
          </label>}
          <span>{variation === 'Slide' ? '5/7 · Pick C once on the G string and slide to D at fret 7.'
            : variation === 'Bend' ? '7b9 · Bend G string fret 7 up a whole step. Stay on 7 and match the E at 9.'
            : 'Fifth position · Play A–C–D–E. Rest and shift to fret 9 for the E major triad. Resolve to A.'}</span>
        </div>
      )}
      <PracticeFretboard recordedPart={!!controls.mix && controls.level > 0} enabled={(!presenting || withTab) && (!!study || state.chords.length > 0)}
        presenting={presenting} study={study} lesson={lesson} showTitle={showTitle}
        onPresent={() => { setWithTab(true); onPresentingChange(true); }} tabButton={tabButton}>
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
              {audioOnly && <div className="rounded-lg border border-border bg-card px-4 py-3">
                <p className="truncate font-semibold">{state.sourceFile?.name}</p>
                {preview && <p className="text-sm text-brand-gold">Add your first note below to see four-line bass tab here.</p>}
              </div>}
              <VideoContainer className={audioOnly ? 'hidden' : undefined} mix={controls.mix} studyVisible={!!study} loopOverride={lesson?.loop} onMediaChange={setMedia} presenting={presenting} showTitle={showTitle} showInfo={false} topOverlay={overlay} navigatorVisible={navigatorVisible} />
            </div>
            {!presenting && <PlaybackControls className={overlay ? 'practice-landscape-transport' : undefined} />}
          </>
        )}
      </PracticeFretboard>
      {state.sourceFile && media && /\.wav$/i.test(state.sourceFile.name) && (
        <div hidden={presenting} className="w-full">
          <PracticeMixControls song={state.sourceFile} media={media} controls={controls} />
        </div>
      )}
      {!presenting && !lesson && <PracticeLoopControls precise={!!preview} />}
      {!lesson && state.sourceFile && <div hidden={presenting} className="w-full">
        <BassTrackEditor editing={!!preview} onPreview={setPreview} />
      </div>}
      {!presenting && (
        <>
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
              onClick={() => { setWithTab(false); onPresentingChange(true); }}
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
