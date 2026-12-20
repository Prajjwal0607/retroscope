import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { SchemaOutputMap } from '../shared/schemas';
import type { ClaimCheckResult } from './ai';
import { MODEL_FALLBACK_EVENT, type ModelFallbackDetail } from './ai/events';
import { NavTabs, STEPS, type ScreenId, type StepId } from './components/NavTabs';
import { getProfile } from './profiles';
import { CommandPalette, type Command } from './components/ui/CommandPalette';
import { AuthScreen } from './components/auth';
import type { StoryResult } from './components/stories';
import { UploadScreen } from './components/upload';
import { usePersistentState, type AuthSession } from './storage';
import type { EvidenceItem, Finding, ProfileId, UploadedFile, UserSettings } from './types';

const FindingsScreen = lazy(() =>
  import('./components/findings').then((m) => ({ default: m.FindingsScreen })),
);
const PlanScreen = lazy(() =>
  import('./components/plan').then((m) => ({ default: m.PlanScreen })),
);
const StoriesScreen = lazy(() =>
  import('./components/stories').then((m) => ({ default: m.StoriesScreen })),
);
const ReportScreen = lazy(() =>
  import('./components/report').then((m) => ({ default: m.ReportScreen })),
);
const SettingsScreen = lazy(() =>
  import('./components/settings').then((m) => ({ default: m.SettingsScreen })),
);

/** Root application shell with persistent state, tab navigation, and lazy screens. */
export default function App() {
  const [session, setSession, sessionMeta] = usePersistentState<AuthSession | null>(
    'retroscope:session',
    null,
  );
  const [screen, setScreen] = useState<ScreenId>('upload');
  const [profile, setProfile, profileMeta] = usePersistentState<ProfileId>(
    'retroscope:profile',
    'personal',
  );
  const [files, setFiles, filesMeta] = usePersistentState<UploadedFile[]>('retroscope:files', []);
  const [evidence, setEvidence, evidenceMeta] = usePersistentState<EvidenceItem[]>(
    'retroscope:evidence',
    [],
  );
  const [findings, setFindings, findingsMeta] = usePersistentState<Finding[]>(
    'retroscope:findings',
    [],
  );
  const [plan, setPlan, planMeta] = usePersistentState<SchemaOutputMap['plan'] | null>(
    'retroscope:plan',
    null,
  );
  const [story, setStory, storyMeta] = usePersistentState<StoryResult | null>(
    'retroscope:story',
    null,
  );
  const [settings, setSettings, settingsMeta] = usePersistentState<UserSettings>(
    'retroscope:settings',
    { apiKey: '', model: '' },
  );
  const [goalsDraft, setGoalsDraft] = usePersistentState<string>('retroscope:goals-draft', '');
  const [claimsDraft, setClaimsDraft] = usePersistentState<string>('retroscope:claims-draft', '');
  const [claimsResults, setClaimsResults] = usePersistentState<ClaimCheckResult[]>(
    'retroscope:claims-results',
    [],
  );
  const [contents, setContents] = useState<string[]>([]);
  const [modelNotice, setModelNotice] = useState<ModelFallbackDetail | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [wrappedSignal, setWrappedSignal] = useState(0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onFallback = (event: Event) => setModelNotice((event as CustomEvent<ModelFallbackDetail>).detail);
    window.addEventListener(MODEL_FALLBACK_EVENT, onFallback);
    return () => window.removeEventListener(MODEL_FALLBACK_EVENT, onFallback);
  }, []);
  const mainRef = useRef<HTMLElement>(null);
  const didMountRef = useRef(false);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const heading = mainRef.current?.querySelector('h2');
    if (heading instanceof HTMLElement) {
      heading.focus();
    }
  }, [screen]);

  const saveError =
    sessionMeta.saveError ??
    profileMeta.saveError ??
    filesMeta.saveError ??
    evidenceMeta.saveError ??
    findingsMeta.saveError ??
    planMeta.saveError ??
    storyMeta.saveError ??
    settingsMeta.saveError;

  const completed: Record<StepId, boolean> = {
    upload: evidence.length > 0,
    findings: findings.length > 0,
    report: evidence.length > 0 && findings.length > 0,
    plan: plan !== null,
    stories: story !== null,
  };
  const doneCount = STEPS.filter((s) => completed[s.id]).length;
  const nextStep = STEPS.find((s) => !completed[s.id]);
  const NEXT_COPY: Record<StepId, string> = {
    upload: 'Load a sample year or upload your files to begin.',
    findings: 'Run "Analyse my year" to get evidence-backed findings.',
    report: 'See your year in numbers once findings are ready.',
    plan: 'Generate a capacity-sized plan for next year.',
    stories: 'Write a story you can safely share.',
  };
  const evidenceCount = evidence.filter((item) => !item.isRollup).length;

  const commands: Command[] = [
    ...STEPS.map((step, index) => ({
      id: `go-${step.id}`,
      label: `Go to ${step.label}`,
      group: 'Navigate',
      hint: completed[step.id] ? 'Done' : `Step ${index + 1}`,
      icon: step.icon,
      keywords: step.hint,
      run: () => setScreen(step.id),
    })),
    {
      id: 'go-settings',
      label: 'Open Settings',
      group: 'Navigate',
      icon: '⚙',
      keywords: 'model api key gemini preferences',
      run: () => setScreen('settings'),
    },
    {
      id: 'wrapped',
      label: 'Play Year Wrapped',
      group: 'Actions',
      hint: 'Slideshow',
      icon: '▶',
      keywords: 'story slides present wrapped',
      run: () => {
        setScreen('stories');
        setWrappedSignal((n) => n + 1);
      },
    },
    { id: 'print', label: 'Print or save as PDF', group: 'Actions', icon: '⎙', run: () => window.print() },
    { id: 'signout', label: 'Sign out', group: 'Account', icon: '⏻', run: () => setSession(null) },
  ];

  const handleToggleEvidencePrivate = (id: string, isPrivate: boolean) => {
    setEvidence((prev) => prev.map((item) => (item.id === id ? { ...item, isPrivate } : item)));
  };

  return (
    <div className="min-h-screen text-slate-900">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-sky-500 text-white shadow-lift"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="11" cy="11" r="6" />
                  <path d="m20 20-4.5-4.5" strokeLinecap="round" />
                </svg>
              </span>
              <div className="min-w-0 leading-tight">
                <h1 className="text-lg font-semibold tracking-tight text-slate-900">RetroScope</h1>
                <p className="hidden truncate text-[11px] text-slate-500 sm:block">Your year, with receipts</p>
              </div>
            </div>
            {session && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label="Open command menu"
                  className="flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-500 transition hover:text-slate-900 hover:shadow-card"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="6" />
                    <path d="m20 20-4.5-4.5" strokeLinecap="round" />
                  </svg>
                  <span className="hidden xl:inline">Search…</span>
                  <kbd className="hidden rounded border border-slate-200 bg-slate-50 px-1 font-sans text-[10px] sm:inline">Ctrl K</kbd>
                </button>
                <span className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 md:inline-flex">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                  {getProfile(profile).label} · {evidenceCount.toLocaleString('en-US')} items
                </span>
                <span
                  className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium lg:inline-flex ${
                    settings.apiKey
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span aria-hidden="true">✦</span>
                  {settings.apiKey ? 'Your Gemini key' : 'Gemini · server'}
                </span>
                <button
                  type="button"
                  onClick={() => setScreen('settings')}
                  aria-label="Settings"
                  aria-pressed={screen === 'settings'}
                  className={`grid h-9 w-9 place-items-center rounded-xl border transition-colors ${
                    screen === 'settings'
                      ? 'border-ink bg-ink text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:shadow-card'
                  }`}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
                  </svg>
                </button>
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1 pl-1 pr-1 sm:pr-2">
                  <span
                    aria-hidden="true"
                    className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-brand-100 to-sky-100 text-[11px] font-semibold uppercase text-brand-800"
                  >
                    {session.userId.slice(0, 2)}
                  </span>
                  <span className="hidden max-w-[8rem] truncate text-xs font-medium text-slate-700 sm:inline">
                    {session.userId}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSession(null)}
                    className="rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  >
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
          {session && (
            <div className="flex items-center gap-4 pb-2.5">
              <div className="min-w-0 flex-1">
                <NavTabs screen={screen} onSelect={setScreen} completed={completed} />
              </div>
              <div className="hidden shrink-0 items-center gap-2 lg:flex" aria-label={`${doneCount} of ${STEPS.length} steps done`} role="img">
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-600 to-sky-500 transition-all"
                    style={{ width: `${(doneCount / STEPS.length) * 100}%` }}
                  />
                </div>
                <span className="text-xs font-medium tabular-nums text-slate-600">
                  {doneCount}/{STEPS.length}
                </span>
              </div>
            </div>
          )}
        </div>
      </header>
      <main ref={mainRef} id="main" tabIndex={-1} className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        {modelNotice && (
          <div
            role="status"
            className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <p>
              <span className="font-semibold">Model switched.</span> <code className="rounded bg-white/70 px-1">{modelNotice.requestedModel}</code>{' '}
              wasn&apos;t available, so RetroScope used <code className="rounded bg-white/70 px-1">{modelNotice.usedModel}</code>.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setScreen('settings');
                  setModelNotice(null);
                }}
                className="btn btn-sm border border-amber-300 bg-white text-amber-950 hover:bg-amber-100"
              >
                Open Settings
              </button>
              <button
                type="button"
                onClick={() => setModelNotice(null)}
                className="btn btn-sm text-amber-900 hover:bg-amber-100"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
        {saveError && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
            {saveError}
          </div>
        )}
        {!session ? (
          <AuthScreen onAuthenticated={setSession} />
        ) : (
        <>
        {nextStep && screen !== nextStep.id && screen !== 'settings' && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 via-white to-sky-50 px-4 py-3">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-xl bg-white text-brand-700 shadow-card">
                {nextStep.icon}
              </span>
              <p className="text-sm text-slate-700">
                <span className="font-semibold text-slate-900">Next: {nextStep.label}.</span> {NEXT_COPY[nextStep.id]}
              </p>
            </div>
            <button type="button" onClick={() => setScreen(nextStep.id)} className="btn-primary btn-sm">
              Go to {nextStep.label} →
            </button>
          </div>
        )}
        <div role="tabpanel" key={screen} className="animate-fade-up">
          <Suspense fallback={<p className="text-sm text-slate-600">Loading screen…</p>}>
            {screen === 'upload' && (
              <UploadScreen
                profile={profile}
                onProfileChange={setProfile}
                files={files}
                contents={contents}
                evidence={evidence}
                onDataChange={(nextFiles, nextContents, nextEvidence) => {
                  setFiles(nextFiles);
                  setContents(nextContents);
                  setEvidence(nextEvidence);
                }}
                onPrefillRoles={(goals, claims) => {
                  if (goals) setGoalsDraft(goals);
                  if (claims) setClaimsDraft(claims);
                }}
              />
            )}
            {screen === 'findings' && (
              <FindingsScreen
                profile={profile}
                evidence={evidence}
                findings={findings}
                onFindingsChange={setFindings}
                onToggleEvidencePrivate={handleToggleEvidencePrivate}
                claimsDraft={claimsDraft}
                onClaimsDraftChange={setClaimsDraft}
                claimsResults={claimsResults}
                onClaimsResultsChange={setClaimsResults}
              />
            )}
            {screen === 'report' && (
              <ReportScreen
                profile={profile}
                evidence={evidence}
                findings={findings}
                claimsResults={claimsResults}
                onNavigate={setScreen}
              />
            )}
            {screen === 'plan' && (
              <PlanScreen
                profile={profile}
                evidence={evidence}
                findings={findings}
                goalsDraft={goalsDraft}
                onGoalsDraftChange={setGoalsDraft}
                plan={plan}
                onPlanChange={setPlan}
                onNavigateToFindings={() => setScreen('findings')}
              />
            )}
            {screen === 'stories' && (
              <StoriesScreen
                profile={profile}
                evidence={evidence}
                findings={findings}
                story={story}
                onStoryChange={setStory}
                userId={session.userId}
                wrappedSignal={wrappedSignal}
              />
            )}
            {screen === 'settings' && (
              <SettingsScreen settings={settings} onChange={setSettings} />
            )}
          </Suspense>
        </div>
        </>
        )}
      </main>
      {session && <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />}
      <footer className="no-print border-t border-slate-200/70 bg-white/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:px-6">
          <p>
            <span className="font-semibold text-slate-700">RetroScope</span> · Evidence-backed reflection for people and
            teams
          </p>
          <ul className="flex flex-wrap items-center gap-2">
            {['Data stays in your browser', 'Every insight cited', 'Private items never shared', 'Powered by Gemini'].map(
              (label) => (
                <li key={label} className="rounded-full border border-slate-200 bg-white px-2.5 py-1">
                  {label}
                </li>
              ),
            )}
          </ul>
        </div>
      </footer>
    </div>
  );
}
