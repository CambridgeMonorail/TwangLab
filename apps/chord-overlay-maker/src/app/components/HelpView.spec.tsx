
import { render } from '@testing-library/react';
import { HelpView } from './HelpView';

describe('HelpView', () => {
  it('should render successfully', () => {
    const { baseElement } = render(<HelpView />);
    expect(baseElement).toBeTruthy();
  });

  it('should display JSON format guide', () => {
    const { getByText } = render(<HelpView />);

    expect(getByText('JSON Chord Data Format Guide')).toBeTruthy();
    expect(getByText('Simple Format')).toBeTruthy();
    expect(getByText('Enhanced Format with Metadata (Option 1)')).toBeTruthy();
    expect(getByText('Enhanced Format with Metadata (Option 2)')).toBeTruthy();
  });
});
