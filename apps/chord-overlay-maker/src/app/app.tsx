import { ChordMakerProvider } from './context/ChordMakerContext';
import { MainLayout } from './components/MainLayout';
import { FileInputs } from './components/FileInputs';
import { VideoContainer } from './components/VideoContainer';
import { PlaybackControls } from './components/PlaybackControls';
import { ShadcnDemo } from './components/ShadcnDemo';

export function App() {
  return (
    <ChordMakerProvider>
      <MainLayout>
        <div className="mb-8">
          <ShadcnDemo />
        </div>
        <FileInputs />
        <VideoContainer className="mt-8" />
        <PlaybackControls className="mt-4" />
      </MainLayout>
    </ChordMakerProvider>
  );
}

export default App;
