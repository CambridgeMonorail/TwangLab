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
    const draw = (force: boolean) => {
      const ratio = window.devicePixelRatio || 1;
      const cssWidth = canvas.clientWidth;
      const width = Math.round(cssWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      // ResizeObserver also delivers an initial notification on every new cue.
      if (width !== canvas.width || height !== canvas.height) {
        canvas.width = width;
        canvas.height = height;
      } else if (!force) return;
      else g.clearRect(0, 0, 1766, 330);
      g.setTransform(canvas.width / 1766, 0, 0, canvas.height / 330, 0, 0);
      paintHarmony(g, model, start, active, target, cssWidth < 650);
    };
    draw(true);
    const observer = new ResizeObserver(() => draw(false));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [model, start, active, target]);
  const label = [model.now, model.later].filter(c => c.symbol).map(c =>
    [c.symbol, ...c.pitches.map(p => c.tones.get(p)?.name)].join(' ')).join(' → ');
  return <canvas ref={ref} className="stage-harmony" role="img"
    aria-label={label + '. ' + model.hint + '. Frets ' + start + '–' + (start + 4)} />;
}
