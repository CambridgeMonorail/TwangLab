import { useMemo } from 'react';
import { ChordMakerProvider, useChordMaker } from './context/ChordMakerContext';
import { MainLayout } from './components/MainLayout';
import { SetupView } from './components/SetupView';
import { PlaybackView } from './components/PlaybackView';
import { HelpView } from './components/HelpView';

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
      case 'help':
        return <HelpView />;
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
    </ChordMakerProvider>
  );
}

export default App;
