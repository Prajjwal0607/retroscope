import { useId, useState } from 'react';
import { countVotes } from '../../ai';
import type { FindingVote } from '../../types';

interface TeamVoteBarProps {
  authors: string[];
  votes?: Record<string, FindingVote>;
  onVote: (author: string, vote: FindingVote) => void;
}

/** Per-author Agree/Disagree voting controls for team profile findings. */
export function TeamVoteBar({ authors, votes, onVote }: TeamVoteBarProps) {
  const selectId = useId();
  const choices = authors.length > 0 ? authors : ['Me'];
  const [selectedAuthor, setSelectedAuthor] = useState(choices[0]);
  const activeAuthor = choices.includes(selectedAuthor) ? selectedAuthor : choices[0];
  const currentVote = votes?.[activeAuthor];
  const counts = countVotes(votes);

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-3 text-xs">
      <label htmlFor={selectId} className="font-medium text-slate-700">
        Vote as
        <select
          id={selectId}
          value={activeAuthor}
          onChange={(event) => setSelectedAuthor(event.target.value)}
          className="ml-2 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
        >
          {choices.map((author) => (
            <option key={author} value={author}>
              {author}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        aria-pressed={currentVote === 'agree'}
        onClick={() => onVote(activeAuthor, 'agree')}
        className={`rounded border px-2.5 py-1 font-medium ${
          currentVote === 'agree'
            ? 'border-emerald-700 bg-emerald-700 text-white'
            : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
        }`}
      >
        Agree ({counts.agree})
      </button>
      <button
        type="button"
        aria-pressed={currentVote === 'disagree'}
        onClick={() => onVote(activeAuthor, 'disagree')}
        className={`rounded border px-2.5 py-1 font-medium ${
          currentVote === 'disagree'
            ? 'border-rose-700 bg-rose-700 text-white'
            : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
        }`}
      >
        Disagree ({counts.disagree})
      </button>
    </div>
  );
}
