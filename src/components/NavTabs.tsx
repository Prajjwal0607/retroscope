import { useRef } from 'react';

export type ScreenId = 'upload' | 'findings' | 'plan' | 'stories' | 'settings';

export const SCREENS: ReadonlyArray<{ id: ScreenId; label: string }> = [
  { id: 'upload', label: 'Upload' },
  { id: 'findings', label: 'Findings' },
  { id: 'plan', label: 'Plan' },
  { id: 'stories', label: 'Stories' },
  { id: 'settings', label: 'Settings' },
];

interface NavTabsProps {
  screen: ScreenId;
  onSelect: (screen: ScreenId) => void;
}

/** Accessible tablist navigation for switching between RetroScope screens. */
export function NavTabs({ screen, onSelect }: NavTabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleTabKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = (index + delta + SCREENS.length) % SCREENS.length;
    onSelect(SCREENS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <nav aria-label="Primary">
      <div role="tablist" className="flex flex-wrap gap-2">
        {SCREENS.map((tab, index) => {
          const selected = screen === tab.id;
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
              onClick={() => onSelect(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(index, event)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                selected ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
