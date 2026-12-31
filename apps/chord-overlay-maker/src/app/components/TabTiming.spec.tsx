import { fireEvent, render, screen } from '@testing-library/react';
import { TabTiming, useTabTiming } from './TabTiming';

function Control() {
  const timing = useTabTiming();
  return <TabTiming {...timing} />;
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.removeItem('twanglab.tabLeadMs');
});

it('remembers a visual lead across sessions and allows resetting it', () => {
  localStorage.setItem('twanglab.tabLeadMs', '999');
  const view = render(<Control />);
  const select = () => screen.getByRole('combobox', { name: 'Tab timing' });
  expect(select()).toHaveValue('0');
  fireEvent.change(select(), { target: { value: '60' } });
  view.unmount();
  render(<Control />);
  expect(select()).toHaveDisplayValue('60 ms earlier');
  fireEvent.change(select(), { target: { value: '0' } });
  expect(localStorage.getItem('twanglab.tabLeadMs')).toBe('0');
});

it('allows a delay even if the browser blocks storage', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Blocked'); });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Blocked'); });
  render(<Control />);
  const select = screen.getByLabelText('Tab timing');
  fireEvent.change(select, { target: { value: '-40' } });
  expect(select).toHaveDisplayValue('40 ms later');
});
