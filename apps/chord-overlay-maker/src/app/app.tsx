import { useMemo } from 'react';
import { ChordMakerProvider, useChordMaker } from './context/ChordMakerContext';
import { Toaster } from '@chord-overlay-maker/ui';
import { MainLayout } from './components/MainLayout';
import { SetupView } from './components/SetupView';
import { PlaybackView } from './components/PlaybackView';
import { HelpView } from './components/HelpView';
import { ChordsPage } from './components/chords/ChordsPage';
import { EditorView } from './components/editor/EditorView';
import { ChordDetectionTestPage } from './pages/ChordDetectionTestPage';

function AppContent() {
  const { state, setActiveTab } = useChordMaker();
  const { activeTab, videoUrl, chords } = state;

  const hasFiles = useMemo(() => !!videoUrl && chords.length > 0, [videoUrl, chords]);

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'setup':
        return <SetupView />;
      case 'playback':
        return <PlaybackView />;
      case 'editor':
        return <EditorView />;
      case 'help':
        return <HelpView />;
      case 'chords':
        return <ChordsPage />;
      case 'test':
        return <ChordDetectionTestPage />;
      default:
        return <SetupView />;
    }
  };

  return (
    <MainLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      hasFiles={hasFiles}
    >
      {renderActiveTab()}
    </MainLayout>
  );
}

export function App() {
  return (
    <ChordMakerProvider>
      <AppContent />
      <Toaster position="top-right" />
    </ChordMakerProvider>
  );
}

export default App;
