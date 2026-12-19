import { useState } from 'react';
import type { EvidenceItem } from '../../types';

interface PrivateReviewListProps {
  items: EvidenceItem[];
  suggestedIds: Set<string>;
  onTogglePrivate: (id: string, isPrivate: boolean) => void;
}

/** Expandable review list for items suggested as private, each with a Private checkbox. */
export function PrivateReviewList({
  items,
  suggestedIds,
  onTogglePrivate,
}: PrivateReviewListProps) {
  const [expanded, setExpanded] = useState(false);
  const reviewItems = items.filter((item) => suggestedIds.has(item.id) || item.isPrivate);

  if (reviewItems.length === 0) return null;

  return (
    <section className="rounded-lg border border-amber-300 bg-amber-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-amber-950">
          Suggested private items: {suggestedIds.size} (marked private:{' '}
          {items.filter((i) => i.isPrivate).length})
        </p>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="rounded border border-amber-700 bg-white px-3 py-1 text-xs font-medium text-amber-950 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-900"
        >
          {expanded ? 'Hide private items' : 'Review private items'}
        </button>
      </div>
      {expanded && (
        <ul className="mt-3 space-y-2">
          {reviewItems.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-3 rounded border border-amber-200 bg-white p-3"
            >
              <div className="text-xs text-slate-800">
                <span className="font-semibold text-slate-900">{item.id}</span> ({item.source}
                {item.date ? `, ${item.date}` : ''}): {item.text}
              </div>
              <label className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-900">
                <input
                  type="checkbox"
                  checked={item.isPrivate}
                  onChange={(event) => onTogglePrivate(item.id, event.target.checked)}
                  className="h-4 w-4 accent-slate-900"
                />
                Private
              </label>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
