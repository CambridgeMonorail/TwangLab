import { FC, useEffect, useState, useCallback } from 'react';
import { useChordMaker } from '../../context/ChordMakerContext';
import { EditorLayout } from './EditorLayout';
import { 
  Button, 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter
} from '@chord-overlay-maker/ui';
import { toast } from 'sonner';
import { 
  validateChordData, 
  exportChordDataAsJson, 
  downloadFile, 
  generateExportFilename 
} from '../../utils/dataExport';
import { Download, Save, AlertCircle } from 'lucide-react';

/**
 * EditorView component provides the main editor interface for editing chord data and song metadata.
 * This component initializes the editor state when mounted and provides the complete editing experience.
 */
export const EditorView: FC = () => {
  const { 
    initializeEditor, 
    state, 
    setChords, 
    setMetadata, 
    setEditorDirty 
  } = useChordMaker();
  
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
    const validation = validateChordData(editingChords, editingMetadata);
    setValidationErrors(validation.errors);
    
    if (!validation.isValid) {
      setShowExportDialog(true);
      return;
    }
    
    // Generate JSON preview
    const jsonData = exportChordDataAsJson(editingChords, editingMetadata);
    setExportPreview(jsonData);
    setShowExportDialog(true);
  }, [state.editorState]);

  const handleDownload = useCallback(() => {
    const { editingMetadata } = state.editorState;
    const filename = generateExportFilename(editingMetadata);
    
    downloadFile(exportPreview, filename);
    setShowExportDialog(false);
    
    toast.success(`Exported to ${filename}`);
  }, [exportPreview, state.editorState]);

  const handleSave = useCallback(() => {
    const { editingChords, editingMetadata } = state.editorState;
    
    // Validate data
    const validation = validateChordData(editingChords, editingMetadata);
    
    if (!validation.isValid) {
      toast.error('Cannot save: Please fix validation errors first');
      return;
    }
    
    // Apply changes to main state
    setChords(editingChords);
    setMetadata(editingMetadata);
    setEditorDirty(false);
    
    toast.success('Changes saved successfully');
  }, [state.editorState, setChords, setMetadata, setEditorDirty]);

  const isDirty = state.editorState.isDirty;

  return (
    <div className="h-full flex flex-col">
      {/* Header with save/export buttons */}
      <div className="flex-shrink-0 p-4 border-b bg-card">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Chord Editor</h1>
          <div className="flex items-center gap-2">
            {isDirty && (
              <span className="text-sm text-muted-foreground">
                • Unsaved changes
              </span>
            )}
            <Button 
              onClick={handleSave}
              disabled={!isDirty}
              className="gap-2"
            >
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
            <Button 
              onClick={handleExport}
              variant="outline"
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Export JSON
            </Button>
          </div>
        </div>
      </div>

      {/* Main editor content */}
      <div className="flex-1 min-h-0">
        <EditorLayout />
      </div>

      {/* Export Dialog */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {validationErrors.length > 0 ? 'Validation Errors' : 'Export Chord Data'}
            </DialogTitle>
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
