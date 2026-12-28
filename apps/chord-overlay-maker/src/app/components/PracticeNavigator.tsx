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
  navigatorKey, stage, lesson, study, exercise, title, notes: line, answerTab, beats, firstFret: fixedStart, route, showFingerings, guideOutput, loop,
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
  useLayoutEffect(() => {
    if (!media || !study) return;
    // A busy or throttled compositor can skip a frame at the attack. Wake
    // at the next boundary too, always checking the actual media position.
    let timer: ReturnType<typeof setTimeout> | undefined;
    function sync() {
      clearTimeout(timer);
      if (!media) return;
      const time = media.currentTime;
      const next = firstAfter(boundaries, time);
      cueClock.publish(boundaries[next - 1] ?? 0);
      if (!media.paused && !media.seeking && !media.ended && media.playbackRate > 0 && next < boundaries.length) {
        timer = setTimeout(sync, Math.max(8, (boundaries[next] - time) * 1000 / media.playbackRate));
      }
    }
    const events = ['playing', 'pause', 'seeking', 'seeked', 'ratechange', 'ended'];
    events.forEach(event => media.addEventListener(event, sync));
    sync();
    return () => {
      clearTimeout(timer);
      events.forEach(event => media.removeEventListener(event, sync));
    };
  }, [boundaries, cueClock, media, study]);
  const cue = study && studyCue(study, chords, notes, currentTime);
  const sounding = cue?.sounding;
  const upcoming = cue ? cue.note : notes.find(note => note.time >= currentTime - 0.08);
  const harmony = cue ? undefined : chordsAt(chords, currentTime);
  const current = cue?.current ?? harmony?.current?.name;
  const next = cue?.next ?? harmony?.next?.name;
  const positions = useMemo(() => study ? studyPositions(notes) : undefined, [study, notes]);
  const following = lesson && currentTime >= lesson.landing ? undefined : next;
  const model = useMemo(() => navigatorHarmony(navigatorKey, current, following),
    [navigatorKey, current, following]);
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
    const drawTab = createTabPainter(context, notes, beats, stage, !!study, lesson);
    const paint = (time: number) => {
      if (!width || !height) return;
      if (study) {
        const boundary = firstAfter(boundaries, time);
        cueClock.publish(boundaries[boundary - 1] ?? 0);
      }
      // Update the chord cue on the same frame as the tab crossing.
      if (lesson && (lesson.dominant > clock.read() && time >= lesson.dominant ||
        lesson.landing > clock.read() && time >= lesson.landing)) clock.publish(time);
      drawTab(time, width, height, playhead, speed);
    };

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const offset = canvas.getBoundingClientRect().left - videoFrame.getBoundingClientRect().left;
      playhead = navigatorPlayheadX(videoFrame.clientWidth) - offset;
      speed = lesson || study ? width / studyScrollSeconds : navigatorScrollSpeed(videoFrame.clientWidth);
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint(media.currentTime);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    observer.observe(videoFrame);
    resize();
    const stop = watchMediaFrames(media, paint);
    return () => {
      stop();
      observer.disconnect();
    };
  }, [clock, cueClock, boundaries, stage, lesson, study, beats, media, videoFrame, notes]);

  return (
    <section ref={setNavigatorPanel} className={`practice-navigator${showFingerings ? ' practice-navigator-with-fingerings' : ''}`} aria-label="Navigator practice tab">
      {stage ? <>
        <header>
          <b>TwangLab</b>
          <span>{exercise}</span>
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
          {!lesson && upcoming && <span className="stage-position">{study && (sounding ? 'Now · ' : 'Next · ')}String {6 - upcoming.string} · Fret {upcoming.fret}</span>}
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
            ? `${study ? 'Arranged' : 'Generated'} tablature. ${sounding ? 'Playing' : 'Upcoming'} ${upcoming.target ? 'chord target' : 'connecting note'} on string ${6 - upcoming.string}, fret ${upcoming.fret}.`
            : study ? 'Arranged tablature. No upcoming notes.' : 'Generated tablature. No upcoming notes.'} />
      </div>
    </section>
  );
}
