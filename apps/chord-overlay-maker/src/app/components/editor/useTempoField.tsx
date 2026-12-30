import { useState } from 'react';
import { Input, Label } from '@chord-overlay-maker/ui';
import { BPM_CONSTRAINTS, isValidBPM } from '../../constants/metadata';

// Keep partial text out of chart metadata. The editor also needs to know
// whether Save can be clicked before the field loses focus.
export function useTempoField(value: number | undefined, commit: (bpm?: number) => void) {
  const [draft, setDraft] = useState<string>();
  const [showError, setShowError] = useState(false);
  const text = draft ?? value?.toString() ?? '';
  const trimmed = text.trim();
  const bpm = trimmed === '' ? undefined : Number(trimmed.replace(',', '.'));
  const invalid = bpm !== undefined && (!/^\d+(?:[.,]\d*)?$/.test(trimmed) || !isValidBPM(bpm));
  const changed = !invalid && bpm !== value;
  const reset = () => {
    setDraft(undefined);
    setShowError(false);
  };

  const field = (
    <div className="space-y-2">
      <Label htmlFor="bpm">BPM (Beats Per Minute)</Label>
      <Input
        id="bpm"
        inputMode="decimal"
        placeholder={`Enter BPM (${BPM_CONSTRAINTS.min}-${BPM_CONSTRAINTS.max})`}
        value={text}
        aria-invalid={showError && invalid}
        aria-describedby={showError && invalid ? 'bpm-error' : undefined}
        onChange={event => setDraft(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter') event.currentTarget.blur();
          if (event.key === 'Escape') reset();
        }}
        onBlur={() => {
          if (invalid) {
            setShowError(true);
            return;
          }
          if (changed) commit(bpm);
          reset();
        }}
      />
      {showError && invalid && (
        <p id="bpm-error" role="alert" className="text-xs text-destructive">
          Enter a tempo between {BPM_CONSTRAINTS.min} and {BPM_CONSTRAINTS.max} BPM or press Escape to undo.
        </p>
      )}
    </div>
  );
  return { field, changed, invalid };
}
