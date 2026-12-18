import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ChordMakerProvider, useChordMaker } from '../context/ChordMakerContext';
import { INITIAL_APP_STATE } from '../state/initialState';
import { buildTurnaround } from '../utils/turnaround';
import { decodeChart } from '../utils/validation';
import { PracticeFretboard } from './PracticeFretboard';

const fixture = resolve(__dirname, '../../../../../docs/fixtures/leave-four-open.json');
const { chords, study } = decodeChart(JSON.parse(readFileSync(fixture, 'utf8')));
const duration = 234.8135;
const turnaround = buildTurnaround(chords, duration);
if (!study || !turnaround) throw new Error('Expected both Leave Four Open practice modes');

it.each(['practice', 'turnaround', 'study'])('keeps the %s panel still between chord changes', mode => {
  let publish: (time: number) => void;
  const renderFrame = vi.fn(() => null);
  function Panel() {
    publish = useChordMaker().clock.publish;
    return <PracticeFretboard enabled presenting={false} showTitle onPresent={vi.fn()} tabButton={{ current: null }}
      study={mode === 'study' ? study : undefined}
      lesson={mode === 'turnaround' ? turnaround : undefined}>
      {renderFrame}
    </PracticeFretboard>;
  }
  render(<ChordMakerProvider initialState={{ ...INITIAL_APP_STATE, chords, duration }}><Panel /></ChordMakerProvider>);
  if (mode === 'practice') fireEvent.click(screen.getByText('Show practice fretboard'));
  act(() => publish(0.175));
  renderFrame.mockClear();
  for (const time of [0.4, 0.777, 1.6, 1.97, 2.58]) act(() => publish(time));
  expect(renderFrame).not.toHaveBeenCalled();
  act(() => publish(2.582));
  if (mode === 'practice') {
    expect(screen.getByText('Current').parentElement).toHaveTextContent('E7');
    act(() => publish(0.175));
    expect(screen.getByText('Current').parentElement).toHaveTextContent('Am7');
  } else {
    expect(renderFrame).not.toHaveBeenCalled();
  }
});
