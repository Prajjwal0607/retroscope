import { useState } from 'react';
import { UploadScreen } from './components/upload';
import { usePersistentState } from './storage';
import type { EvidenceItem, ProfileId, UploadedFile } from './types';

/** Root application shell with persistent state and Upload screen. */
export default function App() {
  const [profile, setProfile, profileMeta] = usePersistentState<ProfileId>(
    'yearlens:profile',
    'personal',
  );
  const [files, setFiles, filesMeta] = usePersistentState<UploadedFile[]>('yearlens:files', []);
  const [evidence, setEvidence, evidenceMeta] = usePersistentState<EvidenceItem[]>(
    'yearlens:evidence',
    [],
  );
  const [, setGoalsDraft] = usePersistentState<string>('yearlens:goals-draft', '');
  const [, setClaimsDraft] = usePersistentState<string>('yearlens:claims-draft', '');
  const [contents, setContents] = useState<string[]>([]);

  const saveError = profileMeta.saveError ?? filesMeta.saveError ?? evidenceMeta.saveError;

  const handleDataChange = (
    nextFiles: UploadedFile[],
    nextContents: string[],
    nextEvidence: EvidenceItem[],
  ) => {
    setFiles(nextFiles);
    setContents(nextContents);
    setEvidence(nextEvidence);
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
        <h1 className="text-2xl font-bold tracking-tight">YearLens</h1>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        {saveError && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
            {saveError}
          </div>
        )}
        <UploadScreen
          profile={profile}
          onProfileChange={setProfile}
          files={files}
          contents={contents}
          evidence={evidence}
          onDataChange={handleDataChange}
          onPrefillRoles={(goals, claims) => {
            if (goals) setGoalsDraft(goals);
            if (claims) setClaimsDraft(claims);
          }}
        />
      </main>
    </div>
  );
}
