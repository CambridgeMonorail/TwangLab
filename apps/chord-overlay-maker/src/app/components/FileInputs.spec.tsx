import { render, fireEvent, waitFor } from '@testing-library/react';
import { ChordMakerProvider } from '../context/ChordMakerContext';
import { FileInputs } from './FileInputs';

// Mock file for testing
const createMockFile = (content: string, name: string, type: string) => {
  const file = new File([content], name, { type });
  return file;
};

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

  it('should accept JSON chord files', async () => {
    const { getByLabelText } = renderFileInputs();
    
    const jsonContent = JSON.stringify([
      { name: 'Bm', time: 0.046 },
      { name: 'D', time: 4.04 },
      { name: 'G', time: 10.54 }
    ]);
    
    const file = createMockFile(jsonContent, 'test-chords.json', 'application/json');
    const input = getByLabelText('Chord Data') as HTMLInputElement;
    
    // Mock FileReader
    const mockFileReader = {
      readAsText: jest.fn(),
      onload: null as any,
      onerror: null as any,
      result: jsonContent
    };
    
    (global as any).FileReader = jest.fn(() => mockFileReader);
    
    fireEvent.change(input, { target: { files: [file] } });
    
    // Simulate FileReader onload
    if (mockFileReader.onload) {
      mockFileReader.onload({ target: { result: jsonContent } } as any);
    }
    
    expect(mockFileReader.readAsText).toHaveBeenCalledWith(file);
  });

  it('should accept text chord files', async () => {
    const { getByLabelText } = renderFileInputs();
    
    const textContent = '0:30:C\n1:15:Am\n2:00:F';
    const file = createMockFile(textContent, 'test-chords.txt', 'text/plain');
    const input = getByLabelText('Chord Data') as HTMLInputElement;
    
    const mockFileReader = {
      readAsText: jest.fn(),
      onload: null as any,
      onerror: null as any,
      result: textContent
    };
    
    (global as any).FileReader = jest.fn(() => mockFileReader);
    
    fireEvent.change(input, { target: { files: [file] } });
    
    if (mockFileReader.onload) {
      mockFileReader.onload({ target: { result: textContent } } as any);
    }
    
    expect(mockFileReader.readAsText).toHaveBeenCalledWith(file);
  });

  it('should display format guide for both JSON and text formats', () => {
    const { getByText } = renderFileInputs();
    
    expect(getByText('JSON Format (Recommended)')).toBeTruthy();
    expect(getByText('Text Format (Legacy)')).toBeTruthy();
    expect(getByText('JSON or text file with chord timing data')).toBeTruthy();
  });
});
