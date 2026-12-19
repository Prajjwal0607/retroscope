import { useId, useState } from 'react';
import { buildAuditPrompt, buildStoryPrompt, callAi } from '../../ai';
import { computeMonthlyMetrics, summariseMetrics } from '../../metrics';
import { filterPublicEvidence, filterPublicFindings, removeLeakedSentences } from '../../privacy';
import { getProfile } from '../../profiles';
import type { EvidenceItem, Finding, ProfileId } from '../../types';
import { StoryCard } from './StoryCard';

export interface StoryResult {
  title: string;
  markdown: string;
  audienceId: string;
  privacyStatus: string;
}

interface StoriesScreenProps {
  profile: ProfileId;
  evidence: EvidenceItem[];
  findings: Finding[];
  story: StoryResult | null;
  onStoryChange: (story: StoryResult | null) => void;
}

/** Stories screen with audience selection, pre-prompt privacy filter, and leak audit. */
export function StoriesScreen({
  profile,
  evidence,
  findings,
  story,
  onStoryChange,
}: StoriesScreenProps) {
  const audienceSelectId = useId();
  const profileConfig = getProfile(profile);
  const [audienceId, setAudienceId] = useState(profileConfig.storyAudiences[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedAudience =
    profileConfig.storyAudiences.find((a) => a.id === audienceId) ??
    profileConfig.storyAudiences[0];

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setCopied(false);
    try {
      const isPrivateAudience = selectedAudience.id === 'private';
      const usedEvidence = isPrivateAudience ? evidence : filterPublicEvidence(evidence);
      const usedFindings = isPrivateAudience ? findings : filterPublicFindings(findings);
      const metrics = summariseMetrics(computeMonthlyMetrics(usedEvidence));

      const prompt = buildStoryPrompt(profileConfig, selectedAudience, usedEvidence, usedFindings, metrics);
      const generated = await callAi('story', prompt, 'story');

      let finalMarkdown = generated.markdown;
      let privacyStatus = 'Private audience — includes private items (audit skipped).';

      if (!isPrivateAudience) {
        const privateItems = evidence.filter((item) => item.isPrivate);
        if (privateItems.length > 0) {
          const audit = await callAi('audit', buildAuditPrompt(finalMarkdown, privateItems), 'audit');
          const cleaned = removeLeakedSentences(finalMarkdown, audit.leaks);
          finalMarkdown = cleaned.markdown;
          privacyStatus =
            cleaned.removedCount > 0
              ? `Removed ${cleaned.removedCount} sentences that matched private items`
              : 'Privacy check passed';
        } else {
          privacyStatus = 'Privacy check passed';
        }
      }

      onStoryChange({
        title: generated.title,
        markdown: finalMarkdown,
        audienceId: selectedAudience.id,
        privacyStatus,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate story.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!story) return;
    await navigator.clipboard.writeText(`# ${story.title}\n\n${story.markdown}`);
    setCopied(true);
  };

  const handleDownload = () => {
    if (!story) return;
    const blob = new Blob([`# ${story.title}\n\n${story.markdown}\n`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `retroscope-${profile}-${story.audienceId}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-labelledby="stories-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="stories-heading" tabIndex={-1} className="text-xl font-semibold text-slate-900">
          Stories
        </h2>
        <button
          type="button"
          disabled={evidence.length === 0 || loading}
          onClick={handleGenerate}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? 'Writing story…' : 'Generate story'}
        </button>
      </div>

      <div>
        <label htmlFor={audienceSelectId} className="block text-sm font-medium text-slate-900">
          Audience
        </label>
        <select
          id={audienceSelectId}
          value={selectedAudience.id}
          onChange={(event) => setAudienceId(event.target.value)}
          className="mt-1 w-full max-w-md rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        >
          {profileConfig.storyAudiences.map((aud) => (
            <option key={aud.id} value={aud.id}>
              {aud.label}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-600">{selectedAudience.instructions}</p>
      </div>

      <div aria-live="polite" className="text-sm text-slate-700">
        {loading && 'Generating story and running privacy check…'}
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          <span>{error}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={evidence.length === 0 || loading}
              onClick={handleGenerate}
              className="rounded border border-red-700 bg-white px-3 py-1 text-xs font-medium text-red-900 hover:bg-red-100 disabled:opacity-50"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => {
                onStoryChange({
                  title: `Demo Story (${selectedAudience.label})`,
                  markdown: `## Year in Review\n- Loaded ${evidence.length} evidence items.\n- Precomputed Demo mode output (no private items included).`,
                  audienceId: selectedAudience.id,
                  privacyStatus: 'Demo mode — Privacy check passed',
                });
                setError(null);
              }}
              className="rounded border border-red-700 bg-white px-3 py-1 text-xs font-medium text-red-900 hover:bg-red-100"
            >
              Load demo story
            </button>
          </div>
        </div>
      )}

      {story && (
        <StoryCard
          story={story}
          copied={copied}
          onCopy={handleCopy}
          onDownload={handleDownload}
        />
      )}
    </section>
  );
}
