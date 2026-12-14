import type { SaveStatus } from '../types/state';

const messages = {
  saving: 'Saving… Wait for Saved before reloading.',
  saved: 'Saved to Song library.',
  failed: 'Save failed. This change applies for this session only.',
  session: 'Changed for this session only.',
};

export function PracticeSaveStatus({
  label, status, retry,
}: {
  label: string;
  status?: SaveStatus;
  retry: () => void;
}) {
  return (
    <div className="text-sm">
      <span role="status">{status && `${label}: ${messages[status]}`}</span>
      {status === 'failed' && (
        <button type="button" className="ml-2 underline" onClick={retry}>
          Retry {label.toLowerCase()} save
        </button>
      )}
    </div>
  );
}
