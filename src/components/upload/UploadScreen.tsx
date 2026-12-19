import { useMemo, useState } from 'react';
import { DEFAULT_AUTHOR, MAX_FILES, MAX_FILE_BYTES } from '../../config';
import { parseFiles } from '../../parsers';
import { suggestPrivate } from '../../privacy';
import type { EvidenceItem, EvidenceKind, ProfileId, UploadedFile } from '../../types';
import { FileDropZone } from './FileDropZone';
import { FileList } from './FileList';
import { PrivateReviewList } from './PrivateReviewList';
import { ProfilePicker } from './ProfilePicker';
import { loadSampleYear } from './sampleLoader';

interface UploadScreenProps {
  profile: ProfileId;
  onProfileChange: (profile: ProfileId) => void;
  files: UploadedFile[];
  contents: string[];
  evidence: EvidenceItem[];
  onDataChange: (files: UploadedFile[], contents: string[], evidence: EvidenceItem[]) => void;
  onPrefillRoles: (goalsText: string, claimsText: string) => void;
}

/** Infer EvidenceKind from a file name. */
function inferKind(name: string): EvidenceKind {
  const lower = name.toLowerCase();
  if (lower.endsWith('.ics')) return 'calendar';
  if (lower.endsWith('.csv')) return 'csv';
  if (lower.includes('retro')) return 'retro';
  return 'journal';
}

/** Apply suggestPrivate defaults while preserving any existing private flags by item ID. */
function buildEvidence(files: UploadedFile[], contents: string[], prev: EvidenceItem[]) {
  const prevMap = new Map(prev.map((item) => [item.id, item.isPrivate]));
  const result = parseFiles(files, contents);
  const items = result.items.map((item) => ({
    ...item,
    isPrivate: prevMap.get(item.id) ?? suggestPrivate(item),
  }));
  return { items, warnings: result.warnings };
}

/** Upload and privacy review screen for YearLens. */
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="upload-heading" className="text-xl font-semibold text-slate-900">
          Bring your year
        </h2>
        <button
          type="button"
          disabled={loadingSample}
          onClick={handleLoadSample}
          className="rounded-md border border-slate-900 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50"
        >
          {loadingSample ? 'Loading sample…' : 'Load sample year'}
        </button>
      </div>

      <ProfilePicker profile={profile} onChange={onProfileChange} />
      <FileDropZone onFilesSelected={handleFilesSelected} />
      <FileList files={files} onAuthorChange={handleAuthorChange} onRemove={handleRemove} />

      <p className="text-sm font-medium text-slate-700" aria-live="polite">
        Evidence items parsed: {evidence.length}
      </p>

      {warnings.length > 0 && (
        <ul role="alert" className="space-y-1 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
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
