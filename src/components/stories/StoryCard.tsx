import { SafeMarkdown } from './SafeMarkdown';
import type { StoryResult } from './StoriesScreen';

interface StoryCardProps {
  story: StoryResult;
  copied: boolean;
  onCopy: () => void;
  onDownload: () => void;
}

/** Card rendering a generated story with privacy status, Copy, and Download .md actions. */
export function StoryCard({ story, copied, onCopy, onDownload }: StoryCardProps) {
  return (
    <article className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <p className="text-xs font-medium text-emerald-800">{story.privacyStatus}</p>
          <h3 className="mt-1 text-lg font-bold text-slate-900">{story.title}</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCopy}
            className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="rounded border border-slate-900 px-3 py-1.5 text-xs font-medium text-slate-900 hover:bg-slate-100"
          >
            Download .md
          </button>
        </div>
      </div>
      <SafeMarkdown markdown={story.markdown} />
    </article>
  );
}
