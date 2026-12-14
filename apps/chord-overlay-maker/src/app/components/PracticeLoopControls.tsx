import { useState } from 'react';
import { Button } from '@chord-overlay-maker/ui';
import { toast } from 'sonner';
import { useChordMaker } from '../context/ChordMakerContext';
import type { PracticeLoop } from '../types/state';
import { savePracticeLoop } from '../utils/songLibrary';
import { formatTime } from '../utils/time';
import { snapLoopToBeats } from '../utils/beatLoop';

function formatMarker(time: number) {
  const milliseconds = Math.round(time * 1000);
  const remainder = milliseconds % 1000;
  const seconds = formatTime(Math.floor(milliseconds / 1000));
  return remainder ? `${seconds}.${String(remainder).padStart(3, '0')}` : seconds;
}

export function PracticeLoopControls() {
  const { state, setPracticeLoop } = useChordMaker();
  const { practiceLoop: loop, sourceFile, songId, duration, currentTime } = state;
  const [isSaving, setIsSaving] = useState(false);

  if (!state.videoUrl) return null;

  const canSetA = Number.isFinite(duration) && currentTime >= 0 && currentTime < duration;
  const canSetB = loop !== undefined && currentTime > loop.start && currentTime <= duration;
  const hasRange = loop?.end !== undefined && loop.end > loop.start && loop.end <= duration;

  const snapped = hasRange && state.beats ? snapLoopToBeats(loop, state.beats, duration) : undefined;

  const updateLoop = async (next?: PracticeLoop) => {
    setPracticeLoop(next);
    if (!sourceFile || !songId) return;

    setIsSaving(true);
    try {
      await savePracticeLoop(songId, sourceFile, next);
    } catch {
      toast.error('The loop is available for this session. The library could not save it.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section aria-labelledby="practice-loop" className="w-full space-y-3 rounded-lg border border-border bg-card p-4">
      <h3 id="practice-loop" className="font-semibold">Practice loop</h3>
      <p className="text-sm text-muted-foreground">Seek to the start and set A. Seek to the end and set B, then turn on Loop.</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" disabled={isSaving || !canSetA}
          onClick={() => updateLoop({ start: currentTime, enabled: false })}>
          Set A
        </Button>
        <Button type="button" variant="outline" disabled={isSaving || !canSetB}
          onClick={() => loop && updateLoop({ ...loop, end: currentTime })}>
          Set B
        </Button>
        <span aria-live="polite">
          A {loop ? formatMarker(loop.start) : '—'} · B {loop?.end === undefined ? '—' : formatMarker(loop.end)}
        </span>
        <Button type="button" variant={loop?.enabled ? 'default' : 'outline'} aria-pressed={!!loop?.enabled}
          disabled={isSaving || !hasRange}
          onClick={() => loop && updateLoop({ ...loop, enabled: !loop.enabled })}>
          Loop
        </Button>
        {hasRange && (
          <Button type="button" variant="outline" disabled={isSaving || !snapped}
            onClick={() => snapped && updateLoop(snapped)}>
            Snap to beats
          </Button>
        )}
        {hasRange && !state.beats?.length && (
          <span className="text-sm text-muted-foreground">Analyse again to get beat markers.</span>
        )}
        {loop && (
          <Button type="button" variant="ghost" disabled={isSaving} onClick={() => updateLoop()}>
            Clear loop
          </Button>
        )}
      </div>
    </section>
  );
}
