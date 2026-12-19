import type { ValidatedFinding } from '../../shared/schemas';
import { THIN_EVIDENCE_THRESHOLD } from '../config';
import type { EvidenceItem } from '../types';

const BRACKET_GROUP_RE = /\[([^\]]+)\]/g;
const EVIDENCE_ID_RE = /\bE\d+\b/g;

/** Validate findings against real evidence: filter IDs, drop empty, enforce thin rule, recompute authors. */
export function validateFindings(
  findings: ValidatedFinding[],
  evidence: ReadonlyArray<Pick<EvidenceItem, 'id' | 'author'>>,
): ValidatedFinding[] {
  const byId = new Map(evidence.map((item) => [item.id, item]));
  const validated: ValidatedFinding[] = [];

  for (const finding of findings) {
    const validIds: string[] = [];
    const seenIds = new Set<string>();
    for (const id of finding.evidenceIds) {
      if (byId.has(id) && !seenIds.has(id)) {
        seenIds.add(id);
        validIds.push(id);
      }
    }

    if (validIds.length === 0) continue;

    const authors: string[] = [];
    const seenAuthors = new Set<string>();
    for (const id of validIds) {
      const author = byId.get(id)?.author;
      if (author && !seenAuthors.has(author)) {
        seenAuthors.add(author);
        authors.push(author);
      }
    }

    const isThin = validIds.length < THIN_EVIDENCE_THRESHOLD;
    const confidence = isThin ? 'thin' : finding.confidence;
    const thinNote = `Thin evidence: only ${validIds.length} supporting item${validIds.length === 1 ? '' : 's'}.`;
    const caveat = isThin
      ? finding.caveat
        ? `${finding.caveat} (${thinNote})`
        : thinNote
      : finding.caveat;

    validated.push({
      ...finding,
      evidenceIds: validIds,
      authors,
      confidence,
      caveat,
    });
  }

  return validated;
}

/** Extract unique [E12]-style evidence citation IDs from text in order of appearance. */
export function extractCitations(text: string): string[] {
  const citations: string[] = [];
  const seen = new Set<string>();
  let group: RegExpExecArray | null;
  BRACKET_GROUP_RE.lastIndex = 0;

  while ((group = BRACKET_GROUP_RE.exec(text)) !== null) {
    const ids = group[1].match(EVIDENCE_ID_RE);
    if (!ids) continue;
    for (const id of ids) {
      if (!seen.has(id)) {
        seen.add(id);
        citations.push(id);
      }
    }
  }

  return citations;
}
