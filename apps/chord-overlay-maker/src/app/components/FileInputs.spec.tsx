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
    expect(input.accept).toContain('.txt');
    expect(input.accept).toContain('.json');
  });

  it('should display format guide for both JSON and text formats', () => {
    const { getByText } = renderFileInputs();
    
    expect(getByText('JSON Format (Recommended)')).toBeTruthy();
    expect(getByText('Text Format (Legacy)')).toBeTruthy();
    expect(getByText('JSON or text file with chord timing data')).toBeTruthy();
  });
});
