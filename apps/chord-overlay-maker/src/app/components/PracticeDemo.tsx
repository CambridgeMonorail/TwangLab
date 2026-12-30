import { useEffect, useRef, useState } from 'react';
import { ChordMakerProvider } from '../context/ChordMakerContext';
import { createPracticeDemo } from '../utils/practiceDemo';
import { PlaybackControls } from './PlaybackControls';
import { PracticeNavigator } from './PracticeNavigator';
import { PracticeLoopControls } from './PracticeLoopControls';
import { PlaybackSurfaceContext } from './PlaybackSurface';
import { VideoPlayer } from './VideoPlayer';
import './practice-fretboard.css';

type Demo = ReturnType<typeof createPracticeDemo>;

function DemoStage({ demo }: { demo: Demo }) {
  const [media, setMedia] = useState<HTMLMediaElement | null>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  // A detached audio element can continue playing until its buffer runs out.
  useEffect(() => () => media?.pause(), [media]);

  return (
    <div ref={setFrame} className="relative aspect-video w-full overflow-hidden rounded-lg">
      <VideoPlayer onMediaChange={setMedia} />
      <PlaybackSurfaceContext.Provider value={{ media, frame, setNavigatorPanel: null }}>
        <div className="navigator-stage">
          <PracticeNavigator stage navigatorKey={demo.key} notes={demo.notes} beats={demo.state.beats}
            exercise="Four changes" firstFret={0} answerTab="off" showFingerings={false} />
        </div>
      </PlaybackSurfaceContext.Provider>
    </div>
  );
}

export function PracticeDemo() {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [demo, setDemo] = useState<Demo>();

  useEffect(() => () => {
    if (demo?.state.videoUrl) URL.revokeObjectURL(demo.state.videoUrl);
  }, [demo]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <button ref={trigger} type="button" aria-haspopup="dialog"
          className="rounded-lg bg-brand-gold px-4 py-2.5 font-semibold text-slate-950 hover:bg-amber-300"
          onClick={() => {
            setDemo(createPracticeDemo());
            dialog.current?.showModal();
          }}>
          Play demo
        </button>
        <span className="text-sm text-muted-foreground">10-second guitar loop with scrolling tab. No file needed.</span>
      </div>
      <dialog ref={dialog} aria-labelledby="demo-title" onClose={() => {
          setDemo(undefined);
          trigger.current?.focus();
        }}
        style={{ fontFamily: 'system-ui, sans-serif' }} className="m-auto w-full max-w-3xl rounded-xl border border-border bg-background p-3 text-foreground backdrop:bg-black/80">
        <div className="sticky top-0 z-50 mb-3 flex bg-background items-center justify-between gap-2">
          <h2 id="demo-title" className="font-semibold">Four changes · A minor</h2>
          <button type="button" className="rounded-lg border border-border px-3 py-2 font-semibold hover:bg-muted"
            onClick={() => dialog.current?.close()}>Exit demo</button>
        </div>
        <p className="mb-3 text-sm">Follow the gold targets. Try 75% speed on the next pass. Changes stay in this demo.</p>
        {demo && <ChordMakerProvider initialState={demo.state}>
          <div className="flex flex-col items-center gap-3">
            <DemoStage demo={demo} />
            <PlaybackControls allowDiagrams={false} />
            <PracticeLoopControls />
          </div>
        </ChordMakerProvider>}
      </dialog>
    </>
  );
}
