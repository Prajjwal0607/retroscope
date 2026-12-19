import type { FindingHistoryEntry } from '../../types';

interface FindingHistoryListProps {
  history: FindingHistoryEntry[];
}

/** Version history list showing prior revisions and challenge reasons. */
export function FindingHistoryList({ history }: FindingHistoryListProps) {
  if (history.length === 0) return null;

  return (
    <ul className="mt-3 space-y-2 border-t border-slate-200 pt-3 text-xs">
      {history.map((entry) => (
        <li key={entry.version} className="rounded border border-slate-200 bg-slate-50 p-2.5">
          <p className="font-semibold text-slate-900">
            v{entry.version} ({entry.verdict}) · {entry.at.slice(0, 10)}
          </p>
          <p className="text-slate-700">Your challenge: {entry.userReason}</p>
          <p className="text-slate-700">Verdict reason: {entry.reason}</p>
          <p className="mt-1 text-slate-600">Previous title: {entry.finding.title}</p>
        </li>
      ))}
    </ul>
  );
}
