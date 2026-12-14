import { useState } from 'react';
import { ChordMakerProvider, useChordMaker } from './context/ChordMakerContext';
import { Toaster } from '@chord-overlay-maker/ui';
import { MainLayout } from './components/MainLayout';
import { SetupView } from './components/SetupView';
import { PlaybackView } from './components/PlaybackView';
import { HelpView } from './components/HelpView';
import { ChordsPage } from './components/chords/ChordsPage';
import { EditorView } from './components/editor/EditorView';

function AppContent() {
  const { state, setActiveTab } = useChordMaker();
  const { activeTab, videoUrl, chords } = state;
  const [recordingView, setRecordingView] = useState(false);
  const presenting = activeTab === 'playback' && recordingView;

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'setup':
        return <SetupView />;
      case 'playback':
        return <PlaybackView presenting={presenting} onPresentingChange={setRecordingView} />;
      case 'editor':
        return <EditorView />;
      case 'help':
        return <HelpView />;
      case 'chords':
        return <ChordsPage />;
      default:
        return <SetupView />;
    }
  };

  return (
    <>
      <MainLayout
        activeTab={activeTab}
        onTabChange={setActiveTab}
        canPlay={!!videoUrl}
        canEdit={!!videoUrl && chords.length > 0}
        presenting={presenting}
      >
        {renderActiveTab()}
      </MainLayout>
      {!presenting && <Toaster position="top-right" />}
    </>
  );
}

export function App() {
  return (
    <ChordMakerProvider>
      <AppContent />
    </ChordMakerProvider>
  );
}

export default App;
