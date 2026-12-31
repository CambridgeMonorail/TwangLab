import { NavigatorHarmony } from './NavigatorHarmony';
import { navigatorHarmony, studyPositions, type NavigatorKey } from '../utils/navigatorHarmony';
import { createTabPainter, studyScrollSeconds } from '../utils/tabPainter';
import { studyCue, studyRelease } from '../utils/songStudy';
import type { SongStudy } from '../types/data';
import type { Turnaround } from '../utils/turnaround';
import { createPlaybackClock, usePlaybackTime } from '../context/playbackClock';
import { useChordMaker } from '../context/ChordMakerContext';
import { chordsAt, firstAfter } from '../utils/timeline';
import { loopWrapEvent } from '../utils/beatLoop';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  navigatorPlayheadX, navigatorPositionWidth, navigatorScrollSpeed, type NavigatorPositionChange, type PracticeNote,
} from '../utils/practiceNavigator';
import { usePlaybackSurface } from './PlaybackSurface';
import { watchMediaFrames } from '../utils/mediaFrames';
import { startNavigatorGuide } from '../utils/navigatorGuide';
import type { PracticeLoop } from '../types/state';

export type AnswerTab = 'off' | 'full' | 'targets' | 'ear';

type PracticeNavigatorProps = {
  study?: SongStudy;
  tabLeadMs?: number;
  onStall?: (study: SongStudy) => void;
  navigatorKey?: NavigatorKey;
  lesson?: Turnaround;
  stage: boolean;
  exercise: string;
  title?: string;
  answerTab: AnswerTab;
  notes: readonly PracticeNote[];
  beats?: readonly number[];
  firstFret: number;
  route?: readonly NavigatorPositionChange[];
  showFingerings: boolean;
  guideOutput?: GainNode;
  loop?: PracticeLoop;
};

function lessonCue(lesson: Turnaround, time: number) {
  if (time >= lesson.landing) return lesson.descend ? 'Pentatonic · G–E–C–A' : 'Let A ring.';
  if (time >= lesson.dominant) return 'E major · E–G♯–B';
  switch (lesson.variation) {
    case 'Slide': return '5/7 · Slide C to D';
    case 'Bend': return '7b9 · Bend D to E';
    case 'Offbeat': return 'Rest on 1 · Enter on “and”';
    case 'Picked': return 'A minor · A–C–D–E';
  }
}

export function PracticeNavigator({
  navigatorKey, stage, lesson, study, tabLeadMs = 0, onStall, exercise, title, notes: line, answerTab, beats, firstFret: fixedStart, route, showFingerings, guideOutput, loop,
}: PracticeNavigatorProps) {
  const { media, frame: videoFrame, setNavigatorPanel } = usePlaybackSurface();
  const { clock, state: { chords } } = useChordMaker();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const alternating = answerTab !== 'off' && loop?.enabled;
  const [answering, setAnswering] = useState(false);
  useLayoutEffect(() => {
    setAnswering(false);
    if (!alternating || !media) return;
    const advance = () => setAnswering(previous => !previous);
    media.addEventListener(loopWrapEvent, advance);
    return () => media.removeEventListener(loopWrapEvent, advance);
  }, [alternating, media, loop?.start, loop?.end]);

  const notes = useMemo(() => {
    if (answering && answerTab === 'ear') return [];
    if (answering && answerTab === 'targets') return line.filter(note => note.target);
    return line;
  }, [answering, answerTab, line]);
  // Study labels share the canvas clock. Only a boundary crossing needs
  // a React update, and it stays local to Navigator.
  const boundaries = useMemo(() => study ? [
    ...study.sections.map(s => s.time), ...chords.map(c => c.time),
    ...notes.flatMap(note => [note.time, studyRelease(note)]),
  ].sort((a, b) => a - b) : [], [study, notes, chords]);
  const [cueClock] = useState(createPlaybackClock);
  const currentTime = usePlaybackTime(study ? cueClock : clock);
  const shiftIndex = route ? firstAfter(route, currentTime) : 0;
  const firstFret = route?.[shiftIndex - 1]?.firstFret ?? fixedStart;
  const nextShift = route?.[shiftIndex];
  const cue = study && studyCue(study, chords, notes, currentTime);
  const sounding = cue?.sounding;
  const upcoming = cue ? cue.note : notes.find(note => note.time >= currentTime - 0.08);
  const harmony = cue ? undefined : chordsAt(chords, currentTime);
  const current = cue?.current ?? harmony?.current?.name;
  const next = cue?.next ?? harmony?.next?.name;
  const positions = useMemo(() => study ? studyPositions(notes) : undefined, [study, notes]);
  const following = lesson && currentTime >= lesson.landing ? undefined : next;
  const model = useMemo(() => navigatorHarmony(navigatorKey, current, following, study?.instrument),
    [navigatorKey, current, following, study?.instrument]);
  const index = firstAfter(notes, currentTime);
  const last = notes[index - 1];
  const active = cue ? (sounding ? upcoming : undefined)
    : last && currentTime < last.time + (last.sustain ?? 0.45) ? last : undefined;
  const target = notes[index]?.target ? notes[index] : undefined;
  const start = positions?.get(upcoming ?? last) ?? firstFret;
  const showShift = nextShift !== undefined && nextShift.time - currentTime <= 4;

  useLayoutEffect(() => {
    if (!guideOutput || !media || answering) return;
    return startNavigatorGuide(media, guideOutput, notes, loop, !!study);
  }, [guideOutput, loop, media, notes, answering, study]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !videoFrame || !media) return;
    let width = 0;
    let height = 0;
    let playhead = 0;
    let speed = 0;
    const drawTab = createTabPainter(context, notes, beats, stage, study, lesson);
    const paint = (time: number) => {
      if (study) {
        // B is exclusive. Wait for the player's seek instead of briefly
        // highlighting a note that the guide will never play.
        if (!media.paused && loop?.enabled && loop.end !== undefined &&
            loop.start < loop.end && loop.end <= media.duration && time >= loop.end) return;
        // A delayed display must not show the preceding phrase on loop return.
        if (tabLeadMs < 0 && !media.paused && loop?.enabled && media.currentTime >= loop.start) {
          time = Math.max(loop.start, time);
        }
        const boundary = firstAfter(boundaries, time);
        cueClock.publish(boundaries[boundary - 1] ?? 0);
      }
      if (!width || !height) return;
      // Update the chord cue on the same frame as the tab crossing.
      if (lesson && (lesson.dominant > clock.read() && time >= lesson.dominant ||
        lesson.landing > clock.read() && time >= lesson.landing)) clock.publish(time);
      drawTab(time, width, height, playhead, speed);
    };

    let reduced = false;
    const resize = (redraw = true) => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const offset = canvas.getBoundingClientRect().left - videoFrame.getBoundingClientRect().left;
      playhead = navigatorPlayheadX(videoFrame.clientWidth) - offset;
      speed = lesson || study ? width / studyScrollSeconds : navigatorScrollSpeed(videoFrame.clientWidth);
      const ratio = reduced ? 1 : window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (redraw) {
        const lead = media.paused || media.ended ? 0 : tabLeadMs * media.playbackRate / 1000;
        paint(Math.max(0, media.currentTime + lead));
      }
    };

    const observer = new ResizeObserver(() => resize());
    observer.observe(canvas);
    observer.observe(videoFrame);
    resize(false);
    const stop = watchMediaFrames(media, paint, boundaries, tabLeadMs, study ? level => {
      if (level === 'stalled') onStall?.(study);
      else if (window.devicePixelRatio > 1) {
        reduced = true;
        resize(false);
      }
    } : undefined);
    return () => {
      stop();
      observer.disconnect();
    };
  }, [clock, cueClock, boundaries, tabLeadMs, onStall, loop, stage, lesson, study, beats, media, videoFrame, notes]);

  return (
    <section ref={setNavigatorPanel} className={`practice-navigator${showFingerings ? ' practice-navigator-with-fingerings' : ''}`} aria-label="Navigator practice tab">
      {stage ? <>
        <header>
          <b>TwangLab</b>
          <span>{study ? model.title : exercise}</span>
          <span className="stage-scale">{model.caption}</span>
          {title && <span data-testid="song-metadata-overlay">{title}</span>}
        </header>
        <div className="stage-canvas">
          <NavigatorHarmony model={model} start={start} active={active} target={target} />
        </div>
        <div className="stage-cue">
          {!study && <strong role="status">{lesson ? lesson.variation : answering ? 'Your turn' : alternating ? 'Listen' : 'Play along'}</strong>}
          <span>{cue ? cue.section : lesson
            ? lessonCue(lesson, currentTime)
            : showShift ? `Next · Frets ${nextShift.firstFret}–${nextShift.firstFret + 4}` : `Frets ${firstFret}–${firstFret + 4}`}</span>
          {lesson && <span className="stage-position">High E · 7 → 5 · A on {lesson.destination}</span>}
          {!lesson && upcoming && <span className="stage-position">{study && (sounding ? 'Now · ' : 'Next · ')}String {model.tuning.length - upcoming.string} · Fret {upcoming.fret}</span>}
        </div>
      </> : <div className="practice-navigator-heading">
        {alternating
          ? <strong role="status" className="practice-turn">{answering ? 'Your turn' : 'Call'}</strong>
          : <strong>Navigator</strong>}
        <span className="practice-navigator-position">
          Frets {firstFret}–{firstFret + navigatorPositionWidth - 1}{notes.length > 0 && <span> · Gold targets</span>}
        </span>
        <span className="practice-navigator-shift" role="status">
          {showShift && <>Next · Frets {nextShift.firstFret}–{nextShift.firstFret + navigatorPositionWidth - 1}</>}
        </span>
      </div>}
      <div className={stage ? 'stage-canvas' : undefined}>
        <canvas ref={canvasRef} className="practice-navigator-tab" data-testid="navigator-tab" role="img"
          aria-label={upcoming
            ? `${study ? 'Arranged' : 'Generated'} tablature. ${sounding ? 'Playing' : 'Upcoming'} ${upcoming.target ? 'chord target' : 'connecting note'} on string ${model.tuning.length - upcoming.string}, fret ${upcoming.fret}.`
            : study ? 'Arranged tablature. No upcoming notes.' : 'Generated tablature. No upcoming notes.'} />
      </div>
    </section>
  );
}
