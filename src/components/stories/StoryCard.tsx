import { extractHeadings, SafeMarkdown } from './SafeMarkdown';
import type { StoryResult } from './StoriesScreen';

export interface StoryStat {
  label: string;
  value: string;
}

interface StoryCardProps {
  story: StoryResult;
  copied: boolean;
  onCopy: () => void;
  onDownload: () => void;
  onPrint?: () => void;
  eyebrow?: string;
  audienceLabel?: string;
  stats?: StoryStat[];
  byline?: string;
}

/** Editorial story reader: gradient cover, privacy badge, contents, body and export actions. */
export function StoryCard({
  story,
  copied,
  onCopy,
  onDownload,
  onPrint,
  eyebrow,
  audienceLabel,
  stats = [],
  byline,
}: StoryCardProps) {
  const headings = extractHeadings(story.markdown);
  const words = story.markdown.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 220));
  const passed = !/removed|includes private/i.test(story.privacyStatus);

  return (
    <article className="card overflow-hidden">
      <header className="relative overflow-hidden bg-ink px-6 pb-7 pt-6 text-white sm:px-10 sm:pt-8">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-600/50 blur-3xl"
        />
        <div aria-hidden="true" className="absolute -bottom-28 left-10 h-64 w-64 rounded-full bg-sky-500/30 blur-3xl" />
        <div className="relative space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-200">
              {eyebrow ?? 'Year in review'}
            </p>
            <div className="no-print flex items-center gap-2">
              <button type="button" onClick={onCopy} className="btn btn-sm border border-white/25 bg-white/10 text-white hover:bg-white/20">
                {copied ? 'Copied!' : 'Copy'}
              </button>
              <button type="button" onClick={onDownload} className="btn btn-sm bg-white text-ink hover:bg-slate-100">
                Download .md
              </button>
              {onPrint && (
                <button type="button" onClick={onPrint} className="btn btn-sm border border-white/25 bg-white/10 text-white hover:bg-white/20">
                  Print
                </button>
              )}
            </div>
          </div>
          <h3 className="max-w-3xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{story.title}</h3>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            {audienceLabel && <span className="rounded-full bg-white/10 px-2.5 py-1">For: {audienceLabel}</span>}
            <span className="rounded-full bg-white/10 px-2.5 py-1">{minutes} min read</span>
            {byline && <span className="rounded-full bg-white/10 px-2.5 py-1">By {byline}</span>}
          </div>
          {stats.length > 0 && (
            <dl className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <dt className="text-[11px] uppercase tracking-wider text-slate-400">{stat.label}</dt>
                  <dd className="mt-0.5 text-2xl font-semibold tabular-nums">{stat.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </header>

      <div
        className={`flex items-center gap-2 border-b px-6 py-2.5 text-xs font-medium sm:px-10 ${
          passed ? 'border-emerald-100 bg-emerald-50 text-emerald-900' : 'border-amber-100 bg-amber-50 text-amber-950'
        }`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3 5 6v6c0 4.2 3 7.6 7 9 4-1.4 7-4.8 7-9V6l-7-3Z" strokeLinejoin="round" />
          {passed && <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />}
        </svg>
        <span>{story.privacyStatus}</span>
      </div>

      <div className="grid gap-8 px-6 py-8 sm:px-10 xl:grid-cols-[1fr_180px]">
        <div className="min-w-0 max-w-[68ch]">
          <SafeMarkdown markdown={story.markdown} variant="editorial" />
        </div>
        {headings.length > 1 && (
          <nav aria-label="Story contents" className="no-print hidden xl:block">
            <div className="sticky top-24 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Contents</p>
              <ul className="space-y-1.5 border-l border-slate-200 text-sm">
                {headings.map((h) => (
                  <li key={h.id} className={h.level === 3 ? 'pl-6' : 'pl-3'}>
                    <a href={`#${h.id}`} className="block text-slate-600 hover:text-brand-700">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        )}
      </div>
    </article>
  );
}
