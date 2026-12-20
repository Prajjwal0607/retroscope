import { useState } from 'react';
import type { EvidenceItem } from '../../types';

interface EvidenceDrawerProps {
  items: EvidenceItem[];
  evidenceById?: Map<string, EvidenceItem>;
  onToggleEvidencePrivate: (id: string, isPrivate: boolean) => void;
}

/** Inline drawer listing supporting evidence items (and covered rows for rollups). */
export function EvidenceDrawer({
  items,
  evidenceById,
  onToggleEvidencePrivate,
}: EvidenceDrawerProps) {
  const [expandedRollups, setExpandedRollups] = useState<Record<string, boolean>>({});

  if (items.length === 0) {
    return <p className="mt-3 text-xs text-slate-600">No matching evidence items found.</p>;
  }

  return (
    <ul className="mt-3 space-y-2 border-t border-slate-200 pt-3">
      {items.map((item) => {
        const covered =
          item.isRollup && item.coversIds && evidenceById
            ? item.coversIds
                .map((id) => evidenceById.get(id))
                .filter((row): row is EvidenceItem => row !== undefined)
            : [];
        const isOpen = Boolean(expandedRollups[item.id]);

        return (
          <li key={item.id} className="rounded border border-slate-200 bg-slate-50 p-2.5 text-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5 text-slate-800">
                <p className="font-medium text-slate-900">
                  {item.id} · {item.date ?? 'unknown-date'} · {item.author} · {item.source}
                  {item.isRollup ? ' (Monthly rollup)' : ''}
                </p>
                <p>{item.text}</p>
              </div>
              <label className="flex shrink-0 items-center gap-1.5 font-medium text-slate-900">
                <input
                  type="checkbox"
                  checked={item.isPrivate}
                  onChange={(event) => onToggleEvidencePrivate(item.id, event.target.checked)}
                  className="h-4 w-4 accent-brand-600"
                />
                Private
              </label>
            </div>
            {covered.length > 0 && (
              <div className="mt-2">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() =>
                    setExpandedRollups((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                >
                  {isOpen ? 'Hide covered rows' : `Show covered rows (${covered.length})`}
                </button>
                {isOpen && (
                  <ul className="mt-2 space-y-1 border-l-2 border-slate-300 pl-2.5">
                    {covered.map((row) => (
                      <li key={row.id} className="text-[11px] text-slate-700">
                        <span className="font-semibold text-slate-900">{row.id}</span> (
                        {row.date ?? 'unknown-date'}, {row.author}): {row.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
