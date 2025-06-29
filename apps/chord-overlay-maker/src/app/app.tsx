import { ChordMakerProvider } from './context/ChordMakerContext';
import { MainLayout } from './components/MainLayout';
import { FileInputs } from './components/FileInputs';
import { VideoContainer } from './components/VideoContainer';
import { PlaybackControls } from './components/PlaybackControls';

export function App() {
  return (
    <ChordMakerProvider>
      <MainLayout>
        <FileInputs />
        <VideoContainer className="mt-8" />
        <PlaybackControls className="mt-4" />
      </MainLayout>
    </ChordMakerProvider>
  );
}

export default App;
