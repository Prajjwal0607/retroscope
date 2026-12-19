import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { SchemaOutputMap } from '../shared/schemas';
import type { ClaimCheckResult } from './ai';
import { NavTabs, type ScreenId } from './components/NavTabs';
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

  const handleToggleEvidencePrivate = (id: string, isPrivate: boolean) => {
    setEvidence((prev) => prev.map((item) => (item.id === id ? { ...item, isPrivate } : item)));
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
          <h1 className="text-2xl font-bold tracking-tight">RetroScope</h1>
          {session && (
            <div className="flex flex-wrap items-center gap-4">
              <NavTabs screen={screen} onSelect={setScreen} />
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <span>Signed in: {session.userId}</span>
                <button
                  type="button"
                  onClick={() => setSession(null)}
                  className="rounded border border-slate-300 px-2 py-1 font-medium text-slate-800 hover:bg-slate-100"
                >
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </header>
      <main ref={mainRef} id="main" tabIndex={-1} className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        {saveError && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
            {saveError}
          </div>
        )}
        {!session ? (
          <AuthScreen onAuthenticated={setSession} />
        ) : (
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
        )}
      </main>
    </div>
  );
}
