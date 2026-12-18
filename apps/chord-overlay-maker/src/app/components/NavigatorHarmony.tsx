import { useLayoutEffect, useRef } from 'react';
import { paintHarmony, type Harmony } from '../utils/navigatorHarmony';
import type { PracticeNote } from '../utils/practiceNavigator';

export function NavigatorHarmony({ model, start, active, target }: {
  model: Harmony; start: number; active?: PracticeNote; target?: PracticeNote;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const draw = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      g.setTransform(canvas.width / 1766, 0, 0, canvas.height / 330, 0, 0);
      paintHarmony(g, model, start, active, target, canvas.clientWidth < 650);
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [model, start, active, target]);
  const label = [model.now, model.later].filter(c => c.symbol).map(c =>
    [c.symbol, ...c.pitches.map(p => c.tones.get(p)?.name)].join(' ')).join(' → ');
  return <canvas ref={ref} className="stage-harmony" role="img"
    aria-label={label + '. ' + model.hint + '. Frets ' + start + '–' + (start + 4)} />;
}
