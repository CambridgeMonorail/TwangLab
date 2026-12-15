import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { ChordMakerProvider, useChordMaker } from './context/ChordMakerContext';
import { Toaster } from '@chord-overlay-maker/ui';
import { MainLayout } from './components/MainLayout';
import { SetupView } from './components/SetupView';
import { HelpView } from './components/HelpView';

const PlaybackView = lazy(() => import('./components/PlaybackView').then(module => ({ default: module.PlaybackView })));

const ChordsPage = lazy(() => import('./components/chords/ChordsPage').then(module => ({ default: module.ChordsPage })));

const EditorView = lazy(() => import('./components/editor/EditorView').then(module => ({ default: module.EditorView })));

// Keep the current recording and draft mounted if a view fails to load.
class ViewBoundary extends Component<{ children: ReactNode }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (this.state.failed) {
      return <p role="alert">This view could not open. Other tabs are still available. Save your work before reloading.</p>;
    }
    return <Suspense fallback={<p role="status">Loading view…</p>}>{this.props.children}</Suspense>;
  }
}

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
        <ViewBoundary key={activeTab}>{renderActiveTab()}</ViewBoundary>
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
