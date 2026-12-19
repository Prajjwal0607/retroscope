import { useId, useState } from 'react';

interface ChallengeFormProps {
  onSubmit: (userReason: string, pointedIds: string[]) => Promise<void>;
  onCancel: () => void;
}

/** Form for challenging a finding with a reason and optional evidence IDs. */
export function ChallengeForm({ onSubmit, onCancel }: ChallengeFormProps) {
  const reasonId = useId();
  const idsId = useId();
  const [reason, setReason] = useState('');
  const [idsInput, setIdsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('Please explain why you disagree.');
      return;
    }
    const pointedIds = idsInput
      .split(/[\s,]+/)
      .map((s) => s.trim().toUpperCase())
      .filter((s) => /^E\d+$/.test(s));

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(trimmed, pointedIds);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Challenge failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-3 space-y-3 rounded-md border border-slate-300 bg-slate-50 p-3">
      <div>
        <label htmlFor={reasonId} className="block text-xs font-semibold text-slate-900">
          Why do you disagree?
        </label>
        <textarea
          id={reasonId}
          rows={2}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
        />
      </div>
      <div>
        <label htmlFor={idsId} className="block text-xs font-medium text-slate-700">
          Evidence IDs to consider (optional, e.g. E3, E7)
        </label>
        <input
          id={idsId}
          type="text"
          value={idsInput}
          onChange={(event) => setIdsInput(event.target.value)}
          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
        />
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {submitting ? 'Re-examining…' : 'Submit challenge'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
