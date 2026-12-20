import { useEffect, useRef, type ReactNode } from 'react';

export type ScreenId = 'upload' | 'findings' | 'report' | 'plan' | 'stories' | 'settings';
export type StepId = Exclude<ScreenId, 'settings'>;

const icon = (d: ReactNode) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

export const STEPS: ReadonlyArray<{ id: StepId; label: string; hint: string; icon: ReactNode }> = [
  { id: 'upload', label: 'Upload', hint: 'Bring your files', icon: icon(<path d="M12 15V4m0 0-4 4m4-4 4 4M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />) },
  { id: 'findings', label: 'Findings', hint: 'Evidence-backed insights', icon: icon(<><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" /></>) },
  { id: 'report', label: 'Report', hint: 'Year in numbers', icon: icon(<path d="M4 20V10m6 10V4m6 16v-7m4 7H3" />) },
  { id: 'plan', label: 'Plan', hint: 'Next year, sized right', icon: icon(<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4m8-4v4M4 10h16" /></>) },
  { id: 'stories', label: 'Stories', hint: 'Share it safely', icon: icon(<path d="M5 4h10l4 4v12H5zM15 4v4h4M8 12h8M8 16h6" />) },
];

/** Kept for compatibility: every screen, including Settings. */
export const SCREENS: ReadonlyArray<{ id: ScreenId; label: string }> = [
  ...STEPS.map(({ id, label }) => ({ id, label })),
  { id: 'settings', label: 'Settings' },
];

interface NavTabsProps {
  screen: ScreenId;
  onSelect: (screen: ScreenId) => void;
  completed?: Partial<Record<StepId, boolean>>;
}

/** Accessible step tablist: icon, label, step number or a check when the step is done. */
export function NavTabs({ screen, onSelect, completed = {} }: NavTabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(0, STEPS.findIndex((s) => s.id === screen));

  useEffect(() => {
    const active = tabRefs.current[STEPS.findIndex((s) => s.id === screen)];
    if (active && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [screen]);

  const handleTabKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = (index + delta + STEPS.length) % STEPS.length;
    onSelect(STEPS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <nav aria-label="Primary" className="no-print fade-x -mx-1 overflow-x-auto px-1 scrollbar-none">
      <div role="tablist" className="flex min-w-max items-center gap-1">
        {STEPS.map((tab, index) => {
          const selected = screen === tab.id;
          const done = Boolean(completed[tab.id]);
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              role="tab"
              type="button"
              aria-selected={selected}
              tabIndex={selected || (screen === 'settings' && index === activeIndex) ? 0 : -1}
              onClick={() => onSelect(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(index, event)}
              title={tab.hint}
              className={`group relative flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                selected ? 'bg-ink text-white shadow-sm' : 'text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-card'
              }`}
            >
              <span
                aria-hidden="true"
                className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-semibold ${
                  done
                    ? 'bg-emerald-500 text-white'
                    : selected
                      ? 'bg-white/15 text-white'
                      : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {done ? '✓' : index + 1}
              </span>
              <span className={selected ? 'text-white' : 'text-slate-400 group-hover:text-slate-600'}>{tab.icon}</span>
              {tab.label}
              {done && <span className="sr-only">(done)</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
