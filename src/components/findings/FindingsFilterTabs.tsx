import { useRef } from 'react';
import type { FindingType } from '../../types';

export type FilterType = 'all' | FindingType;

const FILTER_TABS: ReadonlyArray<{ id: FilterType; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pattern', label: 'Pattern' },
  { id: 'turning_point', label: 'Turning point' },
  { id: 'blind_spot', label: 'Blind spot' },
  { id: 'broken_promise', label: 'Broken promise' },
  { id: 'disagreement', label: 'Disagreement' },
];

interface FindingsFilterTabsProps {
  filter: FilterType;
  onChange: (filter: FilterType) => void;
}

/** Accessible tablist for filtering findings by type. */
export function FindingsFilterTabs({ filter, onChange }: FindingsFilterTabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleTabKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = (index + delta + FILTER_TABS.length) % FILTER_TABS.length;
    onChange(FILTER_TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label="Filter findings by type" className="flex flex-wrap gap-2">
      {FILTER_TABS.map((tab, index) => {
        const selected = filter === tab.id;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            role="tab"
            type="button"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleTabKeyDown(index, event)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              selected ? 'bg-ink text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
