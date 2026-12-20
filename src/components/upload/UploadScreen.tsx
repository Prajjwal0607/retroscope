import { useMemo, useState } from 'react';
import { DEFAULT_AUTHOR, MAX_FILES, MAX_FILE_BYTES } from '../../config';
import { suggestPrivate } from '../../privacy';
import type { EvidenceItem, ProfileId, UploadedFile } from '../../types';
import { AnimatedNumber } from '../ui/AnimatedNumber';
import { PageHeader } from '../ui/PageHeader';
import { useToast } from '../ui/Toast';
import { FileDropZone } from './FileDropZone';
import { FileList } from './FileList';
import { PrivateReviewList } from './PrivateReviewList';
import { ProfilePicker } from './ProfilePicker';
import { loadSampleYear } from './sampleLoader';
import { buildEvidence, inferKind } from './uploadHelpers';

interface UploadScreenProps {
  profile: ProfileId;
  onProfileChange: (profile: ProfileId) => void;
  files: UploadedFile[];
  contents: string[];
  evidence: EvidenceItem[];
  onDataChange: (files: UploadedFile[], contents: string[], evidence: EvidenceItem[]) => void;
  onPrefillRoles: (goalsText: string, claimsText: string) => void;
}

/** Upload and privacy review screen for RetroScope. */
export function UploadScreen({
  profile,
  onProfileChange,
  files,
  contents,
  evidence,
  onDataChange,
  onPrefillRoles,
}: UploadScreenProps) {
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loadingSample, setLoadingSample] = useState(false);
  const toast = useToast();

  const suggestedIds = useMemo(
    () => new Set(evidence.filter((item) => suggestPrivate(item)).map((item) => item.id)),
    [evidence],
  );

  const handleFilesSelected = async (fileList: FileList) => {
    const nextWarnings: string[] = [];
    const nextFiles = [...files];
    const nextContents = [...contents];

    for (const file of Array.from(fileList)) {
      if (nextFiles.length >= MAX_FILES) {
        nextWarnings.push(`Limit of ${MAX_FILES} files reached; "${file.name}" skipped.`);
        break;
      }
      if (file.size > MAX_FILE_BYTES) {
        nextWarnings.push(`"${file.name}" exceeds 2 MB limit and was skipped.`);
        continue;
      }
      nextFiles.push({ name: file.name, author: DEFAULT_AUTHOR, kind: inferKind(file.name) });
      nextContents.push(await file.text());
    }

    const parsed = buildEvidence(nextFiles, nextContents, evidence);
    setWarnings([...nextWarnings, ...parsed.warnings]);
    onDataChange(nextFiles, nextContents, parsed.items);
    const added = nextFiles.length - files.length;
    if (added > 0) {
      toast({ title: `${added} file${added === 1 ? '' : 's'} added`, description: `${parsed.items.length} evidence items parsed.` });
    }
  };

  const handleAuthorChange = (index: number, author: string) => {
    const nextFiles = files.map((f, i) => (i === index ? { ...f, author } : f));
    const parsed = buildEvidence(nextFiles, contents, evidence);
    setWarnings(parsed.warnings);
    onDataChange(nextFiles, contents, parsed.items);
  };

  const handleRemove = (index: number) => {
    const nextFiles = files.filter((_, i) => i !== index);
    const nextContents = contents.filter((_, i) => i !== index);
    const parsed = buildEvidence(nextFiles, nextContents, []);
    setWarnings(parsed.warnings);
    onDataChange(nextFiles, nextContents, parsed.items);
  };

  const handleLoadSample = async () => {
    setLoadingSample(true);
    try {
      const sample = await loadSampleYear(profile);
      const parsed = buildEvidence(sample.files, sample.contents, []);
      setWarnings(parsed.warnings);
      onDataChange(sample.files, sample.contents, parsed.items);
      onPrefillRoles(sample.goalsText, sample.claimsText);
      toast({
        title: 'Sample year loaded',
        description: `${parsed.items.length} evidence items from ${sample.files.length} files. Next: Findings.`,
      });
    } catch (err: unknown) {
      setWarnings([err instanceof Error ? err.message : 'Failed to load sample year.']);
    } finally {
      setLoadingSample(false);
    }
  };

  const handleTogglePrivate = (id: string, isPrivate: boolean) => {
    onDataChange(
      files,
      contents,
      evidence.map((item) => (item.id === id ? { ...item, isPrivate } : item)),
    );
  };

  return (
    <section aria-labelledby="upload-heading" className="space-y-6">
      <PageHeader
        id="upload-heading"
        eyebrow="Step 1 · Upload"
        title="Bring your year"
        description="Journals, retros, calendars and CSV logs. Everything is parsed in your browser into evidence items (E1, E2…) that every insight must cite."
        actions={
          <button type="button" disabled={loadingSample} onClick={handleLoadSample} className="btn-secondary">
            {loadingSample ? 'Loading sample…' : 'Load sample year'}
          </button>
        }
      />

      {evidence.length === 0 && (
        <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-8 text-white shadow-lift sm:px-10">
          <div aria-hidden="true" className="absolute -right-16 -top-20 h-64 w-64 animate-float rounded-full bg-brand-600/60 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-24 left-1/3 h-56 w-56 animate-float rounded-full bg-sky-500/40 blur-3xl [animation-delay:2s]" />
          <div className="relative grid items-center gap-6 md:grid-cols-[1.3fr_1fr]">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-200">New here?</p>
              <p className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
                See RetroScope work on a real-looking year in one click.
              </p>
              <p className="max-w-md text-sm text-slate-300">
                Pick a profile below, then load its sample: logs, goals and claims from a full year, ready to analyse.
              </p>
              <button type="button" disabled={loadingSample} onClick={handleLoadSample} className="btn bg-white text-ink hover:bg-slate-100">
                {loadingSample ? 'Loading sample…' : `Try the ${profile} sample`} <span aria-hidden="true">→</span>
              </button>
            </div>
            <ul aria-hidden="true" className="hidden space-y-2 md:block">
              {[
                ['E12', 'Retro: deploy pipeline is flaky…', 'bg-sky-400'],
                ['E47', 'I will automate rollback scripts…', 'bg-violet-400'],
                ['E88', 'Felt overwhelmed by tickets…', 'bg-rose-400'],
              ].map(([id, text, dot], i) => (
                <li
                  key={id}
                  className="animate-slide-in flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs backdrop-blur"
                  style={{ animationDelay: `${i * 120}ms` }}
                >
                  <span className={`h-2 w-2 rounded-full ${dot}`} />
                  <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-medium">{id}</span>
                  <span className="truncate text-slate-300">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <ProfilePicker profile={profile} onChange={onProfileChange} />
      <FileDropZone onFilesSelected={handleFilesSelected} />
      <FileList files={files} onAuthorChange={handleAuthorChange} onRemove={handleRemove} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Files', files.length],
          ['Evidence items', evidence.filter((i) => !i.isRollup).length],
          ['Contributors', new Set(evidence.map((i) => i.author)).size],
          ['Marked private', evidence.filter((i) => i.isPrivate).length],
        ].map(([label, value]) => (
          <div key={label} className="card card-interactive p-4">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
              <AnimatedNumber value={Number(value)} />
            </p>
          </div>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        Evidence items parsed: {evidence.length}
      </p>

      {warnings.length > 0 && (
        <ul role="alert" className="space-y-1 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {warnings.map((warning, index) => (
            <li key={index}>{warning}</li>
          ))}
        </ul>
      )}

      <PrivateReviewList
        items={evidence}
        suggestedIds={suggestedIds}
        onTogglePrivate={handleTogglePrivate}
      />
    </section>
  );
}
