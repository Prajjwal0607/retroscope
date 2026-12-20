import type { ReactNode } from 'react';

interface PageHeaderProps {
  id: string;
  eyebrow: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}

/** Consistent screen header: eyebrow, focusable h2, description and right-aligned actions. */
export function PageHeader({ id, eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl space-y-1.5">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} tabIndex={-1} className="page-title">
          {title}
        </h2>
        {description && <p className="text-sm leading-relaxed text-slate-600">{description}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  children?: ReactNode;
}

/** Friendly empty state used when a screen has nothing to show yet. */
export function EmptyState({ title, children }: EmptyStateProps) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-700">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 19V5m0 14h16M8 15l3-4 3 2 5-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      {children && <div className="max-w-md text-sm text-slate-600">{children}</div>}
    </div>
  );
}
