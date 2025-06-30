import { render } from '@testing-library/react';
import { ChordMakerProvider } from '../context/ChordMakerContext';
import { FileInputs } from './FileInputs';

describe('FileInputs', () => {
  const renderFileInputs = () => {
    return render(
      <ChordMakerProvider>
        <FileInputs />
      </ChordMakerProvider>
    );
  };

  it('should render successfully', () => {
    const { baseElement } = renderFileInputs();
    expect(baseElement).toBeTruthy();
  });

  it('should have accessible video file input', () => {
    const { getByLabelText } = renderFileInputs();
    const input = getByLabelText('Video File') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe('file');
    expect(input.accept).toBe('video/*');
  });

  it('should have accessible chord data input', () => {
    const { getByLabelText } = renderFileInputs();
    const input = getByLabelText('Chord Data') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe('file');
    expect(input.accept).toBe('.json,application/json');
  });

  it('should display JSON format guide', () => {
    const { getByText } = renderFileInputs();
    
    expect(getByText('JSON Chord Data Format Guide')).toBeTruthy();
    expect(getByText('Simple Format')).toBeTruthy();
    expect(getByText('Enhanced Format with Metadata')).toBeTruthy();
    expect(getByText('JSON file with chord timing data and optional metadata')).toBeTruthy();
  });
});
