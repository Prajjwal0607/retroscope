import type { ProfileId, SampleManifest, UploadedFile } from '../../types';

export interface LoadedSample {
  files: UploadedFile[];
  contents: string[];
  goalsText: string;
  claimsText: string;
}

/** Fetch sample manifest.json and its files for the given profile. */
export async function loadSampleYear(profile: ProfileId): Promise<LoadedSample> {
  const manifestRes = await fetch(`/samples/${profile}/manifest.json`);
  if (!manifestRes.ok) {
    throw new Error(`No sample year available for "${profile}" yet.`);
  }

  const manifest = (await manifestRes.json()) as SampleManifest;
  const files: UploadedFile[] = [];
  const contents: string[] = [];
  const goalsParts: string[] = [];
  const claimsParts: string[] = [];

  for (const entry of manifest.files) {
    const fileRes = await fetch(`/samples/${profile}/${entry.name}`);
    if (!fileRes.ok) {
      throw new Error(`Failed to load sample file "${entry.name}".`);
    }
    const text = await fileRes.text();
    files.push({ name: entry.name, author: entry.author, kind: entry.kind });
    contents.push(text);
    if (entry.role === 'goals') goalsParts.push(text.trim());
    if (entry.role === 'claims') claimsParts.push(text.trim());
  }

  return {
    files,
    contents,
    goalsText: goalsParts.join('\n\n'),
    claimsText: claimsParts.join('\n\n'),
  };
}
