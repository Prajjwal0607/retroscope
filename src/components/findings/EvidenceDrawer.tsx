import type { EvidenceItem } from '../../types';

interface EvidenceDrawerProps {
  items: EvidenceItem[];
  onToggleEvidencePrivate: (id: string, isPrivate: boolean) => void;
}

/** Inline drawer listing supporting evidence items with a Private checkbox per item. */
export function EvidenceDrawer({ items, onToggleEvidencePrivate }: EvidenceDrawerProps) {
  if (items.length === 0) {
    return <p className="mt-3 text-xs text-slate-600">No matching evidence items found.</p>;
  }

  return (
    <ul className="mt-3 space-y-2 border-t border-slate-200 pt-3">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-start justify-between gap-3 rounded border border-slate-200 bg-slate-50 p-2.5 text-xs"
        >
          <div className="space-y-0.5 text-slate-800">
            <p className="font-medium text-slate-900">
              {item.id} · {item.date ?? 'unknown-date'} · {item.author} · {item.source}
            </p>
            <p>{item.text}</p>
          </div>
          <label className="flex shrink-0 items-center gap-1.5 font-medium text-slate-900">
            <input
              type="checkbox"
              checked={item.isPrivate}
              onChange={(event) => onToggleEvidencePrivate(item.id, event.target.checked)}
              className="h-4 w-4 accent-slate-900"
            />
            Private
          </label>
        </li>
      ))}
    </ul>
  );
}
