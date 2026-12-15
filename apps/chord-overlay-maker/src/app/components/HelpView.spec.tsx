
import { fireEvent, render } from '@testing-library/react';
import { HelpView } from './HelpView';

describe('HelpView', () => {
  it('explains how to combine triads and scale notes without opening the JSON reference', () => {
    const { getByText } = render(<HelpView />);
    const topic = getByText('Connect triads with pentatonic notes');
    expect(topic.closest('details')).not.toHaveAttribute('open');
    fireEvent.click(topic);
    expect(topic.closest('details')).toHaveAttribute('open');
    const lesson = getByText(/pick three adjacent strings/);
    expect(lesson).toBeVisible();
    expect(lesson).toHaveTextContent('Show pentatonic notes');
    expect(getByText('Simple Format')).not.toBeVisible();
  });

  it('should display JSON format guide', () => {
    const { getByText } = render(<HelpView />);

    expect(getByText('JSON Chord Data Format Guide')).toBeTruthy();
    expect(getByText('Simple Format')).toBeTruthy();
    expect(getByText('Enhanced Format with Metadata')).toBeTruthy();
    expect(getByText('JSON Schema Validation')).toBeTruthy();
  });
});
