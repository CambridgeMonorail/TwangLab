import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { NavigatorMode } from '../utils/practiceNavigator';

export function useNavigatorGuide(mode: NavigatorMode | 'lesson' | 'study') {
  const arranged = mode === 'lesson' || mode === 'study';
  const attempt = useRef(0);
  const guideAudio = useRef<{ context: AudioContext; output: GainNode }>(undefined);
  const [practiceGuide, setPracticeGuide] = useState({ muted: true, volume: 0.35 });
  const [lessonGuide, setLessonGuide] = useState<typeof practiceGuide>();
  const { muted: guideMuted, volume: guideVolume } = arranged && lessonGuide ? lessonGuide : practiceGuide;
  const updateGuide = arranged ? setLessonGuide : setPracticeGuide;
  const setGuideMuted = (muted: boolean) => {
    if (arranged) setLessonGuide(current => ({ ...(current ?? practiceGuide), muted }));
    else setPracticeGuide(current => ({ ...current, muted }));
  };
  useEffect(() => {
    if (!arranged) setLessonGuide(undefined);
    if (guideAudio.current) guideAudio.current.output.gain.value = guideMuted ? 0 : guideVolume;
  }, [arranged, guideMuted, guideVolume]);
  const [guideError, setGuideError] = useState(false);

  // A pending resume belongs to one mode and one unmute gesture.
  useLayoutEffect(() => {
    setGuideError(false);
    return () => { attempt.current++; };
  }, [mode]);

  useEffect(() => () => {
    void guideAudio.current?.context.close();
  }, []);

  const changeGuideMute = (muted: boolean) => {
    const id = ++attempt.current;
    if (muted) {
      if (guideAudio.current) guideAudio.current.output.gain.value = 0;
      setGuideMuted(true);
      return;
    }

    const failed = () => {
      if (id !== attempt.current) return;
      setGuideMuted(true);
      setGuideError(true);
    };
    try {
      if (!guideAudio.current) {
        const context = new AudioContext();
        const output = context.createGain();
        output.connect(context.destination);
        guideAudio.current = { context, output };
      }
      const { context, output } = guideAudio.current;
      output.gain.value = guideVolume;
      setGuideError(false);
      setGuideMuted(false);
      void context.resume().catch(failed);
    } catch {
      failed();
    }
  };

  const changeGuideVolume = (volume: number) => {
    updateGuide({ muted: guideMuted, volume });
    if (guideAudio.current && !guideMuted) guideAudio.current.output.gain.value = volume;
  };

  return {
    guideMuted, guideVolume, guideError, changeGuideMute, changeGuideVolume,
    guideOutput: guideMuted ? undefined : guideAudio.current?.output,
  };
}
