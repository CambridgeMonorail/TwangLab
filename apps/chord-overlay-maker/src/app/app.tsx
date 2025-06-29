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
        <div className="flex flex-col items-center space-y-4 mt-8">
          <VideoContainer />
          <PlaybackControls />
        </div>
      </MainLayout>
    </ChordMakerProvider>
  );
}

export default App;
