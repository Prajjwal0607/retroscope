import { useEffect, useMemo, useState } from 'react';
import { buildAuditPrompt, buildStoryPrompt, callAi } from '../../ai';
import { computeMonthlyMetrics, summariseMetrics } from '../../metrics';
import { filterPublicEvidence, filterPublicFindings, removeLeakedSentences } from '../../privacy';
import { getProfile } from '../../profiles';
import type { EvidenceItem, Finding, ProfileId } from '../../types';
import { monthLabel } from '../report/reportData';
import { PageHeader } from '../ui/PageHeader';
import { useToast } from '../ui/Toast';
import { StoryCard, type StoryStat } from './StoryCard';
import { WrappedSlides } from './WrappedSlides';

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
  userId?: string;
  /** Incremented by the app (e.g. the command menu) to open Year Wrapped. */
  wrappedSignal?: number;
}

type StoryLength = 'short' | 'standard' | 'long';

const LENGTHS: ReadonlyArray<{ id: StoryLength; label: string; hint: string; instruction: string }> = [
  { id: 'short', label: 'Short', hint: '~250 words', instruction: 'Keep it to about 250 words with 2 short sections.' },
  {
    id: 'standard',
    label: 'Standard',
    hint: '~500 words',
    instruction: 'Aim for about 500 words in 3 to 4 sections with ## headings.',
  },
  {
    id: 'long',
    label: 'Long',
    hint: '~900 words',
    instruction: 'Aim for about 900 words in 4 to 6 sections with ## headings, including a short closing reflection.',
  },
];

const STRUCTURE_HINT =
  'Open with a one-paragraph lead that captures the year. Use ## section headings, short paragraphs, a few bullet lists, and at most one > pull quote. Cite evidence IDs in square brackets like [E12] after key facts.';

const AUDIENCE_ICONS = ['🔒', '✦', '◎'];

/** Most frequent year in the evidence, for the story cover. */
function dominantYear(evidence: ReadonlyArray<EvidenceItem>): string {
  const counts = new Map<string, number>();
  for (const item of evidence) {
    if (item.date) counts.set(item.date.slice(0, 4), (counts.get(item.date.slice(0, 4)) ?? 0) + 1);
  }
  const top = Array.from(counts).sort((a, b) => b[1] - a[1])[0];
  return top?.[0] ?? String(new Date().getFullYear());
}

/** Offline Demo mode story built in code from the evidence this audience may see (no AI call). */
function buildDemoStory(
  items: ReadonlyArray<EvidenceItem>,
  storyFindings: ReadonlyArray<Finding>,
  profileLabel: string,
): string {
  const raw = items.filter((i) => !i.isRollup);
  const months = new Map<string, number>();
  for (const item of raw) {
    const m = item.date?.slice(0, 7);
    if (m) months.set(m, (months.get(m) ?? 0) + 1);
  }
  const busiest = Array.from(months).sort((a, b) => b[1] - a[1])[0];
  const authors = Array.from(new Set(raw.map((i) => i.author)));
  const strain = raw.filter((i) => /\b(stressed|tired|burnout|overwhelmed|exhausted|drained)\b/i.test(i.text));
  const wins = raw.filter((i) => /\b(shipped|resolved|automated|launched|finished|completed)\b/i.test(i.text));
  const cite = (list: ReadonlyArray<EvidenceItem>, n = 3) =>
    list.length > 0 ? ` [${list.slice(0, n).map((i) => i.id).join(', ')}]` : '';
  const quoteItem = wins[0] ?? raw[0];
  const quote = quoteItem
    ? (/\bnotes:\s*([^;]+)/i.exec(quoteItem.text)?.[1] ?? quoteItem.text).trim().slice(0, 200)
    : '';

  const lines = [
    `This ${profileLabel.toLowerCase()} year is told through ${raw.length} pieces of evidence from ${authors.length} contributor${
      authors.length === 1 ? '' : 's'
    }${busiest ? `, with the most activity in ${monthLabel(busiest[0], true)}` : ''}. Everything below is drawn from that record.`,
    '',
    '## What went well',
    wins.length > 0
      ? `- **${wins.length} entries** mention shipping, resolving or automating something${cite(wins)}.`
      : '- No clear wins were recorded in the evidence.',
    ...(quote ? ['', `> ${quote}${quoteItem ? ` [${quoteItem.id}]` : ''}`] : []),
    '',
    '## Where it got hard',
    strain.length > 0
      ? `- **${strain.length} entries** mention stress, tiredness or burnout${cite(strain)}.`
      : '- Few strain signals appear in the evidence.',
    '',
    '## What we learned',
    ...(storyFindings.length > 0
      ? storyFindings.slice(0, 4).map((f) => `- **${f.title}.** ${f.summary}${f.evidenceIds.length ? ` [${f.evidenceIds.slice(0, 3).join(', ')}]` : ''}`)
      : ['- Run "Analyse my year" on the Findings screen to add evidence-backed lessons here.']),
    '',
    '---',
    '*Demo mode: this story was assembled in code without Gemini. Private items were left out.*',
  ];
  return lines.join('\n');
}

/** Stories screen: audience and length choice, pre-prompt privacy filter, leak audit and an editorial reader. */
export function StoriesScreen({
  profile,
  evidence,
  findings,
  story,
  onStoryChange,
  userId,
  wrappedSignal = 0,
}: StoriesScreenProps) {
  const profileConfig = getProfile(profile);
  const [audienceId, setAudienceId] = useState(story?.audienceId ?? profileConfig.storyAudiences[0].id);
  const [length, setLength] = useState<StoryLength>('standard');
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const publicEvidence = useMemo(() => filterPublicEvidence(evidence), [evidence]);
  const publicFindings = useMemo(() => filterPublicFindings(findings), [findings]);

  useEffect(() => {
    if (wrappedSignal > 0 && evidence.length > 0) setWrappedOpen(true);
  }, [wrappedSignal, evidence.length]);

  const selectedAudience =
    profileConfig.storyAudiences.find((a) => a.id === audienceId) ?? profileConfig.storyAudiences[0];
  const isPrivateAudience = selectedAudience.id === 'private';
  const privateCount = evidence.filter((item) => item.isPrivate).length;
  const usableEvidence = isPrivateAudience ? evidence : filterPublicEvidence(evidence);
  const usableFindings = isPrivateAudience ? findings : filterPublicFindings(findings);
  const storyAudience =
    profileConfig.storyAudiences.find((a) => a.id === story?.audienceId) ?? selectedAudience;

  const year = useMemo(() => dominantYear(evidence), [evidence]);
  const stats: StoryStat[] = useMemo(() => {
    const raw = usableEvidence.filter((i) => !i.isRollup);
    const months = new Set(raw.map((i) => i.date?.slice(0, 7)).filter(Boolean)).size;
    const authors = new Set(raw.map((i) => i.author)).size;
    return [
      { label: 'Evidence', value: raw.length.toLocaleString('en-US') },
      { label: 'Months', value: String(months) },
      { label: profile === 'team' ? 'People' : 'Sources', value: String(profile === 'team' ? authors : new Set(raw.map((i) => i.source)).size) },
      { label: 'Findings', value: String(usableFindings.length) },
    ];
  }, [usableEvidence, usableFindings.length, profile]);

  const handleGenerate = async () => {
    setLoading(true);
    setStage(0);
    setError(null);
    setCopied(false);
    try {
      const metrics = summariseMetrics(computeMonthlyMetrics(usableEvidence));
      const lengthRule = LENGTHS.find((l) => l.id === length)?.instruction ?? '';
      const audience = {
        ...selectedAudience,
        instructions: `${selectedAudience.instructions} ${lengthRule} ${STRUCTURE_HINT}`,
      };

      setStage(1);
      const prompt = buildStoryPrompt(profileConfig, audience, usableEvidence, usableFindings, metrics);
      const generated = await callAi('story', prompt, 'story');

      let finalMarkdown = generated.markdown;
      let privacyStatus = 'Private audience — includes private items (audit skipped).';

      if (!isPrivateAudience) {
        setStage(2);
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
      toast({ title: 'Story ready', description: privacyStatus });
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
    toast({ title: 'Copied to clipboard', description: 'Paste it anywhere as Markdown.' });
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
    toast({ title: 'Story downloaded', description: link.download });
  };

  const stages = isPrivateAudience
    ? ['Gathering evidence', 'Writing story']
    : ['Removing private items', 'Writing story', 'Auditing for leaks'];

  return (
    <section aria-labelledby="stories-heading" className="space-y-6">
      <PageHeader
        id="stories-heading"
        eyebrow={`${profileConfig.label} · ${year}`}
        title="Stories"
        description="Turn your year into a story for a specific audience. Private items are removed before Gemini sees anything, and a second pass checks the result for leaks."
        actions={
          <button
            type="button"
            disabled={evidence.length === 0}
            onClick={() => setWrappedOpen(true)}
            className="btn relative overflow-hidden bg-gradient-to-r from-brand-600 via-violet-600 to-fuchsia-500 text-white shadow-lift hover:opacity-95"
          >
            <span aria-hidden="true">▶</span> Play Year Wrapped
          </button>
        }
      />

      <WrappedSlides
        open={wrappedOpen}
        onClose={() => setWrappedOpen(false)}
        evidence={publicEvidence}
        findings={publicFindings}
        profileLabel={profileConfig.label}
        year={year}
      />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="no-print space-y-4">
          <div className="card space-y-3 p-4">
            <p id="audience-label" className="text-sm font-semibold text-slate-900">
              Audience
            </p>
            <div role="radiogroup" aria-label="Audience" className="space-y-2">
              {profileConfig.storyAudiences.map((aud, idx) => {
                const checked = aud.id === selectedAudience.id;
                return (
                  <label
                    key={aud.id}
                    className={`flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors ${
                      checked ? 'border-brand-500 bg-brand-50/70 ring-1 ring-brand-500' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="story-audience"
                      value={aud.id}
                      checked={checked}
                      onChange={() => setAudienceId(aud.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm ${
                        checked ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {AUDIENCE_ICONS[idx] ?? '•'}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-slate-900">{aud.label}</span>
                      <span className="mt-0.5 block text-xs leading-snug text-slate-600">{aud.instructions}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="card space-y-3 p-4">
            <p className="text-sm font-semibold text-slate-900">Length</p>
            <div role="radiogroup" aria-label="Story length" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
              {LENGTHS.map((l) => {
                const checked = l.id === length;
                return (
                  <label
                    key={l.id}
                    className={`cursor-pointer rounded-lg px-2 py-1.5 text-center text-xs transition-colors ${
                      checked ? 'bg-white font-semibold text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <input
                      type="radio"
                      name="story-length"
                      value={l.id}
                      checked={checked}
                      onChange={() => setLength(l.id)}
                      className="sr-only"
                    />
                    <span className="block">{l.label}</span>
                    <span className="block text-[10px] font-normal text-slate-500">{l.hint}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div
            className={`rounded-2xl border p-4 text-xs leading-relaxed ${
              isPrivateAudience ? 'border-amber-200 bg-amber-50 text-amber-950' : 'border-emerald-200 bg-emerald-50 text-emerald-950'
            }`}
          >
            <p className="font-semibold">{isPrivateAudience ? 'Private draft' : 'Safe to share'}</p>
            <p className="mt-1">
              {isPrivateAudience
                ? 'This audience may include everything, including private items. Keep it to yourself.'
                : `${privateCount} private item${privateCount === 1 ? '' : 's'} and ${findings.length - usableFindings.length} private finding${
                    findings.length - usableFindings.length === 1 ? '' : 's'
                  } will be left out, then the story is audited for leaks.`}
            </p>
          </div>

          <button
            type="button"
            disabled={evidence.length === 0 || loading}
            onClick={handleGenerate}
            className="btn-brand w-full py-2.5"
          >
            {loading ? 'Writing story…' : story ? 'Regenerate story' : 'Generate story'}
          </button>
          {evidence.length === 0 && (
            <p className="text-xs text-slate-500">Load a sample year or upload files first.</p>
          )}
        </aside>

        <div className="min-w-0 space-y-4">
          <div aria-live="polite" className="sr-only">
            {loading && 'Generating story and running privacy check…'}
          </div>

          {loading && (
            <div className="card p-5">
              <ol className="flex flex-wrap items-center gap-3 text-xs">
                {stages.map((label, idx) => {
                  const done = idx < stage;
                  const active = idx === stage;
                  return (
                    <li key={label} className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-semibold ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : active
                              ? 'animate-pulse bg-brand-600 text-white'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {done ? '✓' : idx + 1}
                      </span>
                      <span className={active ? 'font-medium text-slate-900' : 'text-slate-600'}>{label}</span>
                      {idx < stages.length - 1 && <span aria-hidden="true" className="h-px w-6 bg-slate-300" />}
                    </li>
                  );
                })}
              </ol>
              <div className="mt-5 space-y-3" aria-hidden="true">
                <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
                <div className="h-3 w-3/4 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <span>{error}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={evidence.length === 0 || loading}
                  onClick={handleGenerate}
                  className="btn btn-sm border border-red-300 bg-white text-red-900 hover:bg-red-100"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onStoryChange({
                      title: `${year}: the year in review (demo)`,
                      markdown: buildDemoStory(usableEvidence, usableFindings, profileConfig.label),
                      audienceId: selectedAudience.id,
                      privacyStatus: isPrivateAudience
                        ? 'Demo mode — private audience, includes private items'
                        : 'Demo mode — Privacy check passed',
                    });
                    setError(null);
                  }}
                  className="btn btn-sm border border-red-300 bg-white text-red-900 hover:bg-red-100"
                >
                  Load demo story
                </button>
              </div>
            </div>
          )}

          {!loading && story && (
            <StoryCard
              story={story}
              copied={copied}
              onCopy={handleCopy}
              onDownload={handleDownload}
              onPrint={() => window.print()}
              eyebrow={`${profileConfig.label} · ${year} in review`}
              audienceLabel={storyAudience.label}
              stats={stats}
              byline={userId && userId !== 'guest' ? userId : undefined}
            />
          )}

          {!loading && !story && (
            <div className="card overflow-hidden">
              <div className="relative bg-ink px-8 py-10 text-white">
                <div aria-hidden="true" className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-600/50 blur-3xl" />
                <p className="relative text-xs font-semibold uppercase tracking-[0.16em] text-brand-200">
                  {profileConfig.label} · {year} in review
                </p>
                <p className="relative mt-3 max-w-lg text-3xl font-semibold leading-tight tracking-tight">
                  Your story will appear here.
                </p>
                <p className="relative mt-2 max-w-md text-sm text-slate-300">
                  Pick an audience and a length, then generate. Every fact is drawn from your evidence and cited like{' '}
                  <span className="rounded bg-white/10 px-1">E12</span>.
                </p>
              </div>
              <ul className="grid gap-px bg-slate-100 sm:grid-cols-3">
                {[
                  ['1', 'Filter', 'Private items never reach the prompt.'],
                  ['2', 'Write', 'Gemini writes for the audience you chose.'],
                  ['3', 'Audit', 'A second pass removes anything that leaks.'],
                ].map(([n, title, text]) => (
                  <li key={n} className="bg-white p-5">
                    <p className="text-xs font-semibold text-brand-700">Step {n}</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{title}</p>
                    <p className="mt-1 text-xs text-slate-600">{text}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!loading && story && usableFindings.length > 0 && (
            <section aria-labelledby="story-sources-heading" className="space-y-3">
              <h3 id="story-sources-heading" className="section-title">
                Built from these findings
              </h3>
              <ul className="grid gap-3 sm:grid-cols-2">
                {usableFindings.slice(0, 6).map((f) => (
                  <li key={f.id} className="card p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {f.type.replace('_', ' ')} · {f.confidence}
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-900">{f.title}</p>
                    <p className="mt-1 text-xs text-slate-500">Evidence: {f.evidenceIds.slice(0, 6).join(', ')}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
