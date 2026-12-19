import { lazy, Suspense, useRef, useState } from 'react';
import type { SchemaOutputMap } from '../shared/schemas';
import type { ClaimCheckResult } from './ai';
import type { StoryResult } from './components/stories';
import { UploadScreen } from './components/upload';
import { usePersistentState } from './storage';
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
const SettingsScreen = lazy(() =>
  import('./components/settings').then((m) => ({ default: m.SettingsScreen })),
);

type ScreenId = 'upload' | 'findings' | 'plan' | 'stories' | 'settings';

const SCREENS: ReadonlyArray<{ id: ScreenId; label: string }> = [
  { id: 'upload', label: 'Upload' },
  { id: 'findings', label: 'Findings' },
  { id: 'plan', label: 'Plan' },
  { id: 'stories', label: 'Stories' },
  { id: 'settings', label: 'Settings' },
];

/** Root application shell with persistent state, tab navigation, and lazy screens. */
export default function App() {
  const [screen, setScreen] = useState<ScreenId>('upload');
  const [profile, setProfile, profileMeta] = usePersistentState<ProfileId>(
    'yearlens:profile',
    'personal',
  );
  const [files, setFiles, filesMeta] = usePersistentState<UploadedFile[]>('yearlens:files', []);
  const [evidence, setEvidence, evidenceMeta] = usePersistentState<EvidenceItem[]>(
    'yearlens:evidence',
    [],
  );
  const [findings, setFindings, findingsMeta] = usePersistentState<Finding[]>(
    'yearlens:findings',
    [],
  );
  const [plan, setPlan, planMeta] = usePersistentState<SchemaOutputMap['plan'] | null>(
    'yearlens:plan',
    null,
  );
  const [story, setStory, storyMeta] = usePersistentState<StoryResult | null>(
    'yearlens:story',
    null,
  );
  const [settings, setSettings, settingsMeta] = usePersistentState<UserSettings>(
    'yearlens:settings',
    { apiKey: '', model: '' },
  );
  const [goalsDraft, setGoalsDraft] = usePersistentState<string>('yearlens:goals-draft', '');
  const [claimsDraft, setClaimsDraft] = usePersistentState<string>('yearlens:claims-draft', '');
  const [claimsResults, setClaimsResults] = usePersistentState<ClaimCheckResult[]>(
    'yearlens:claims-results',
    [],
  );
  const [contents, setContents] = useState<string[]>([]);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const saveError =
    profileMeta.saveError ??
    filesMeta.saveError ??
    evidenceMeta.saveError ??
    findingsMeta.saveError ??
    planMeta.saveError ??
    storyMeta.saveError ??
    settingsMeta.saveError;

  const handleToggleEvidencePrivate = (id: string, isPrivate: boolean) => {
    setEvidence((prev) => prev.map((item) => (item.id === id ? { ...item, isPrivate } : item)));
  };

  const handleTabKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = (index + delta + SCREENS.length) % SCREENS.length;
    setScreen(SCREENS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight">YearLens</h1>
          <nav aria-label="Primary">
            <div role="tablist" className="flex gap-2">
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
                    onClick={() => setScreen(tab.id)}
                    onKeyDown={(event) => handleTabKeyDown(index, event)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 ${
                      selected ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        {saveError && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
            {saveError}
          </div>
        )}
        <div role="tabpanel">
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
              />
            )}
            {screen === 'settings' && (
              <SettingsScreen settings={settings} onChange={setSettings} />
            )}
          </Suspense>
        </div>
      </main>
    </div>
  );
}
