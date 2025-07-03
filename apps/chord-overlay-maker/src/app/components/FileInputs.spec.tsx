import { render } from '@testing-library/react';
import { ChordMakerProvider } from '../context/ChordMakerContext';
import { SetupView } from './SetupView';

describe('SetupView', () => {
  const renderSetupView = () => {
    return render(
      <ChordMakerProvider>
        <SetupView />
      </ChordMakerProvider>
    );
  };

  it('should render successfully', () => {
    const { baseElement } = renderSetupView();
    expect(baseElement).toBeTruthy();
  });

  it('should have accessible video file input', () => {
    const { getByLabelText } = renderSetupView();
    const input = getByLabelText('Video File') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe('file');
    expect(input.accept).toBe('video/mp4,video/webm,video/ogg,video/mov,video/quicktime,video/*');
  });

  it('should have accessible chord data input', () => {
    const { getByLabelText } = renderSetupView();
    const input = getByLabelText('Chord Data') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe('file');
    expect(input.accept).toBe('.json,application/json');
  });
});
