import type { EvidenceItem, Finding } from '../types';

/** Return only evidence items not marked private. */
export function filterPublicEvidence(items: EvidenceItem[]): EvidenceItem[] {
  return items.filter((item) => !item.isPrivate);
}

/** Return only findings not marked private. */
export function filterPublicFindings(findings: Finding[]): Finding[] {
  return findings.filter((finding) => !finding.isPrivate);
}
