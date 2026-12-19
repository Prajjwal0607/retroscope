import { parseFiles } from '../../parsers';
import { suggestPrivate } from '../../privacy';
import type { EvidenceItem, EvidenceKind, UploadedFile } from '../../types';

/** Infer EvidenceKind from a file name. */
export function inferKind(name: string): EvidenceKind {
  const lower = name.toLowerCase();
  if (lower.endsWith('.ics')) return 'calendar';
  if (lower.endsWith('.csv')) return 'csv';
  if (lower.includes('retro')) return 'retro';
  return 'journal';
}

/** Parse files and apply suggestPrivate defaults while preserving existing private flags. */
export function buildEvidence(files: UploadedFile[], contents: string[], prev: EvidenceItem[]) {
  const prevMap = new Map(prev.map((item) => [item.id, item.isPrivate]));
  const result = parseFiles(files, contents);
  const items = result.items.map((item) => ({
    ...item,
    isPrivate: prevMap.get(item.id) ?? suggestPrivate(item),
  }));
  return { items, warnings: result.warnings };
}
