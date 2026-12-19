import type { SchemaOutputMap, ValidatedFinding } from '../../shared/schemas';
import { THIN_EVIDENCE_THRESHOLD } from '../config';
import type { EvidenceItem } from '../types';

export type ClaimCheckResult = SchemaOutputMap['claims']['claims'][number];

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

/** Validate claim check results against real evidence IDs and thin-evidence threshold. */
export function validateClaims(
  claims: ReadonlyArray<ClaimCheckResult>,
  evidence: ReadonlyArray<Pick<EvidenceItem, 'id'>>,
): ClaimCheckResult[] {
  const validSet = new Set(evidence.map((e) => e.id));
  return claims.map((entry) => {
    const seen = new Set<string>();
    const evidenceIds = entry.evidenceIds.filter((id) => {
      if (!validSet.has(id) || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    const status: ClaimCheckResult['status'] =
      evidenceIds.length === 0
        ? 'no_evidence'
        : evidenceIds.length < THIN_EVIDENCE_THRESHOLD && entry.status === 'supported'
          ? 'weak'
          : entry.status;
    return { ...entry, evidenceIds, status };
  });
}
