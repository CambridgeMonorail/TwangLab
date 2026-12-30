import { usePlaybackTime } from '../context/playbackClock';
import { Button } from '@chord-overlay-maker/ui';
import { PracticeSaveStatus } from './PracticeSaveStatus';
import { useChordMaker } from '../context/ChordMakerContext';
import { formatTime } from '../utils/time';
import { snapLoopToBeats } from '../utils/beatLoop';

function formatMarker(time: number) {
  const milliseconds = Math.round(time * 1000);
  const remainder = milliseconds % 1000;
  const seconds = formatTime(Math.floor(milliseconds / 1000));
  return remainder ? `${seconds}.${String(remainder).padStart(3, '0')}` : seconds;
}

export function PracticeLoopControls() {
  const { state, clock, setPracticeLoop } = useChordMaker();
  const currentTime = usePlaybackTime(clock);
  const { practiceLoop: loop, duration } = state;

  if (!state.videoUrl) return null;

  const canSetA = Number.isFinite(duration) && currentTime >= 0 && currentTime < duration;
  const canSetB = loop !== undefined && currentTime > loop.start && currentTime <= duration;
  const hasRange = loop?.end !== undefined && loop.end > loop.start && loop.end <= duration;

  const beats = state.study?.beats ?? state.beats;
  const snapped = hasRange && beats ? snapLoopToBeats(loop, beats, duration) : undefined;

  return (
    <section aria-labelledby="practice-loop" className="w-full space-y-3 rounded-lg border border-border bg-card p-4">
      <h3 id="practice-loop" className="font-semibold">Practice loop</h3>
      <p className="text-sm text-muted-foreground">Seek to the start and set A. Seek to the end and set B, then turn on Loop.</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" disabled={!canSetA}
          onClick={() => setPracticeLoop({ start: currentTime, enabled: false })}>
          Set A
        </Button>
        <Button type="button" variant="outline" disabled={!canSetB}
          onClick={() => loop && setPracticeLoop({ ...loop, end: currentTime })}>
          Set B
        </Button>
        <span aria-live="polite">
          A {loop ? formatMarker(loop.start) : '—'} · B {loop?.end === undefined ? '—' : formatMarker(loop.end)}
        </span>
        <Button type="button" variant={loop?.enabled ? 'default' : 'outline'} aria-pressed={!!loop?.enabled}
          disabled={!hasRange}
          onClick={() => loop && setPracticeLoop({ ...loop, enabled: !loop.enabled })}>
          Loop
        </Button>
        {hasRange && (
          <Button type="button" variant="outline" disabled={!snapped}
            onClick={() => snapped && setPracticeLoop(snapped)}>
            Snap to beats
          </Button>
        )}
        {hasRange && !beats?.length && (
          <span className="text-sm text-muted-foreground">{state.study ? 'Unmetered study. Set loop points by ear.' : 'Analyse again to get beat markers.'}</span>
        )}
        {loop && (
          <Button type="button" variant="ghost" onClick={() => setPracticeLoop()}>
            Clear loop
          </Button>
        )}
      </div>
      <PracticeSaveStatus label="Loop" status={state.songSaves?.loop?.status}
        retry={() => setPracticeLoop(loop)} />
    </section>
  );
}
