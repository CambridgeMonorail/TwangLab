import { ChordMakerProvider } from './context/ChordMakerContext';
import { MainLayout } from './components/MainLayout';
import { FileInputs } from './components/FileInputs';

export function App() {
  return (
    <ChordMakerProvider>
      <MainLayout>
        <FileInputs />
      </MainLayout>
    </ChordMakerProvider>
  );
}

export default App;
