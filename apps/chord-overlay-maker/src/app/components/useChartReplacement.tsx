import { useEffect, useState } from 'react';
import {
  Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@chord-overlay-maker/ui';
import { useChordMaker } from '../context/ChordMakerContext';
import { downloadFile, generateExportFilename } from '../utils/dataExport';

// Setup is the only place that replaces the current recording or chart.
// Decide against the latest committed save status, even after an async read.
export function useChartReplacement() {
  const { state } = useChordMaker();
  const [pending, setPending] = useState<{ apply: () => void }>();
  const saving = Object.values(state.songSaves ?? {}).some(save => save?.status === 'saving');
  const status = state.songSaves?.chart?.status;
  const dirty = state.editorState.isDirty;
  const protect = dirty || status === 'failed' || status === 'session';

  useEffect(() => {
    if (pending && !saving && !protect) {
      setPending(undefined);
      pending.apply();
    }
  }, [pending, saving, protect]);

  function exportDraft() {
    // A failed correction can survive reanalysis even when the editor was reset.
    const chords = dirty ? state.editorState.editingChords : state.chords;
    const metadata = dirty ? state.editorState.editingMetadata : state.metadata;
    const draft = { chords, metadata: metadata ?? undefined, study: state.study };
    downloadFile(JSON.stringify(draft, null, 2), generateExportFilename(metadata));
  }

  const cancel = () => setPending(undefined);
  const dialog = pending && (saving || protect) && (
    <Dialog open onOpenChange={open => { if (!open) cancel(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{saving ? 'Waiting for the song library' : 'Keep your chart changes?'}</DialogTitle>
          <DialogDescription>
            {saving ? 'Your recording will stay open until saving finishes.'
              : 'These changes are only in this session. Export a JSON copy before discarding them, or cancel to keep editing.'}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={cancel}>Cancel</Button>
          {!saving && <>
            <Button onClick={exportDraft}>Export JSON</Button>
            <Button variant="destructive" onClick={() => {
              cancel();
              pending.apply();
            }}>Discard changes</Button>
          </>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
  return { requestReplacement: (apply: () => void) => setPending({ apply }), dialog };
}
