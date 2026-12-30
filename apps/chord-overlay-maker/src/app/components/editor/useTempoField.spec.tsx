import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { useTempoField } from './useTempoField';

function setup() {
  const commit = vi.fn();
  function Editor() {
    const [tempo, setTempo] = useState<number | undefined>(110);
    const { field } = useTempoField(tempo, next => {
      commit(next);
      setTempo(next);
    });
    return field;
  }
  render(<Editor />);
  const input = screen.getByLabelText(/BPM/);
  const paste = (value: string) => fireEvent.input(input, {
    inputType: 'insertFromPaste', data: value, target: { value },
  });
  return { input, commit, paste };
}

it.each(['60', '200', '120.75', '120,75'])('commits pasted %s once on Enter', text => {
  const { input, commit, paste } = setup();
  input.focus();
  paste(text);
  expect(input).toHaveValue(text);
  expect(commit).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(commit).toHaveBeenCalledTimes(1);
  expect(commit).toHaveBeenCalledWith(Number(text.replace(',', '.')));
});

it.each(['59.99', '200.01', '120bpm', '1e2', '120..5'])('preserves the previous tempo when correcting %s', text => {
  const { input, commit, paste } = setup();
  paste(text);
  fireEvent.blur(input);
  expect(input).toHaveValue(text);
  expect(input).toHaveAccessibleDescription(/60 and 200/);
  expect(commit).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(input).toHaveValue('110');
  expect(screen.queryByRole('alert')).toBeNull();
  paste('115.5');
  fireEvent.blur(input);
  expect(commit).toHaveBeenCalledTimes(1);
  expect(commit).toHaveBeenCalledWith(115.5);
});

it('only removes the optional tempo when the field is left empty', () => {
  const { input, commit, paste } = setup();
  paste('');
  expect(commit).not.toHaveBeenCalled();
  paste('110');
  fireEvent.blur(input);
  expect(commit).not.toHaveBeenCalled();
  paste('');
  fireEvent.blur(input);
  expect(commit).toHaveBeenCalledWith(undefined);
  expect(input).toHaveValue('');
});
