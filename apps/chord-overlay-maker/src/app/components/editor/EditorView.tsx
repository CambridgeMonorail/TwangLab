import { FC, useEffect, useState, useCallback, useRef } from 'react';
import { useChordMaker } from '../../context/ChordMakerContext';
import { useTempoField } from './useTempoField';
import { EditorLayout } from './EditorLayout';
import { 
  Button, 
  Dialog, 
  DialogContent,
  DialogDescription,
  DialogHeader, 
  DialogTitle, 
  DialogFooter
} from '@chord-overlay-maker/ui';
import { toast } from 'sonner';
import { validateChordData } from '../../utils/validation';
import {
  downloadFile, 
  generateExportFilename 
} from '../../utils/dataExport';
import { Download, Save, AlertCircle } from 'lucide-react';

/**
 * EditorView component provides the main editor interface for editing chord data and song metadata.
 * This component initializes the editor state when mounted and provides the complete editing experience.
 */
export const EditorView: FC = () => {
  const { initializeEditor, state, applyEditorSave, setEditingMetadata } = useChordMaker();
  
  const exportButton = useRef<HTMLButtonElement>(null);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [exportPreview, setExportPreview] = useState('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Initialize editor state when component mounts
  useEffect(() => {
    initializeEditor();
  }, [initializeEditor]);

  const handleExport = useCallback(() => {
    const { editingChords, editingMetadata } = state.editorState;
    
    // Validate data
    const validation = validateChordData({ chords: editingChords, metadata: editingMetadata, study: state.study });
    setValidationErrors(validation.errors);
    
    if (!validation.isValid) {
      setShowExportDialog(true);
      return;
    }
    
    // Generate JSON preview
    const jsonData = JSON.stringify(validation.chart, null, 2);
    setExportPreview(jsonData);
    setShowExportDialog(true);
  }, [state.editorState, state.study]);

  const handleDownload = useCallback(() => {
    const { editingMetadata } = state.editorState;
    const filename = generateExportFilename(editingMetadata);
    
    downloadFile(exportPreview, filename);
    setShowExportDialog(false);
    
    toast.success(`Exported to ${filename}`);
  }, [exportPreview, state.editorState]);

  const handleSave = () => {
    const { editingChords, editingMetadata } = state.editorState;
    const validation = validateChordData({ chords: editingChords, metadata: editingMetadata, study: state.study });
    if (!validation.isValid) {
      toast.error('Could not save the chart', { description: validation.errors[0] });
      return;
    }

    applyEditorSave(validation.chart);
  };

  const saveStatus = state.songSaves?.chart?.status;
  const saveMessage = {
    saving: 'Applied to this session. Saving to Song library…',
    saved: 'Saved to Song library.',
    failed: 'Song library save failed. Applied for this session only. Retry or export JSON to keep the chart.',
    session: 'Applied for this session only. Export JSON to keep the chart.',
  };

  const metadata = state.editorState.editingMetadata;
  const tempo = useTempoField(metadata?.bpm, bpm => setEditingMetadata({ ...metadata, bpm }));
  const isDirty = state.editorState.isDirty || tempo.changed;

  return (
    <div className="h-full flex flex-col">
      {/* Header with save/export buttons */}
      <div className="flex-shrink-0 p-4 border-b bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Chord Editor</h2>
          <div className="flex flex-wrap items-center gap-2">
            {isDirty && (
              <span className="text-sm text-muted-foreground">
                • Unsaved changes
              </span>
            )}
            <Button 
              onClick={handleSave}
              disabled={tempo.invalid || (!isDirty && saveStatus !== 'failed') || saveStatus === 'saving'}
              className="gap-2"
            >
              <Save className="h-4 w-4" />
              {saveStatus === 'failed' && !isDirty ? 'Retry Save' : 'Save Changes'}
            </Button>
            <Button 
              onClick={handleExport}
              disabled={tempo.invalid}
              ref={exportButton}
              variant="outline"
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Export JSON
            </Button>
          </div>
        </div>
        <p role="status" className="text-sm text-muted-foreground">
          {saveStatus && saveMessage[saveStatus]}
        </p>
      </div>

      {state.latestAnalysis && (
        <details className="mx-4 my-2">
          <summary className="cursor-pointer">Latest analysis</summary>
          <p className="text-sm text-muted-foreground">Compare these predictions with the editable timeline below.</p>
          <table className="block max-h-48 overflow-auto text-sm" aria-label="Latest analysis predictions">
            <thead><tr><th scope="col">Time (seconds)</th><th scope="col">Chord</th></tr></thead>
            <tbody>
              {state.latestAnalysis.chords.map((chord, index) => (
                <tr key={index}><td className="pr-4">{chord.time.toFixed(3)}</td><td>{chord.name}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      {/* Main editor content */}
      <div className="flex-1 min-h-0">
        <EditorLayout tempoField={tempo.field} />
      </div>

      {/* Export Dialog */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="max-h-[80vh] min-w-0 max-w-2xl flex flex-col"
          onCloseAutoFocus={event => {
            event.preventDefault();
            exportButton.current?.focus();
          }}>
          <DialogHeader>
            <DialogTitle>
              {validationErrors.length > 0 ? 'Validation Errors' : 'Export Chord Data'}
            </DialogTitle>
            <DialogDescription>
              {validationErrors.length ? 'Review these chart errors before exporting.' : 'Preview and download a portable copy of your chart.'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 min-h-0 overflow-auto">
            {validationErrors.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-4 w-4" />
                  <span>Please fix the following errors before exporting:</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {validationErrors.map((error, index) => (
                    <li key={index} className="text-destructive">{error}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Preview of the JSON data that will be exported:
                </p>
                <pre className="bg-muted p-4 rounded-md text-xs overflow-auto">
                  {exportPreview}
                </pre>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowExportDialog(false)}>
              Cancel
            </Button>
            {validationErrors.length === 0 && (
              <Button onClick={handleDownload} className="gap-2">
                <Download className="h-4 w-4" />
                Download JSON
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
