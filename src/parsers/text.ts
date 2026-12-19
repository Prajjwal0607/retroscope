import type { EvidenceItem, EvidenceKind } from '../types';
import { parseLeadingDate } from './date';

export type RawEvidenceItem = Omit<EvidenceItem, 'id'>;

const HEADING_RE = /^#{1,6}\s+(.*)$/;

/** Split markdown or plain text into evidence items, tracking leading dates. */
export function parseTextFile(
  content: string,
  fileName: string,
  author: string,
): RawEvidenceItem[] {
  const kind: EvidenceKind = fileName.toLowerCase().includes('retro') ? 'retro' : 'journal';
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: string[] = [];
  let buffer: string[] = [];

  const flush = () => {
    if (buffer.length > 0) {
      blocks.push(buffer.join(' ').trim());
      buffer = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flush();
    } else if (HEADING_RE.test(trimmed)) {
      flush();
      blocks.push(trimmed);
    } else {
      buffer.push(trimmed);
    }
  }
  flush();

  const items: RawEvidenceItem[] = [];
  let currentDate: string | null = null;

  for (const block of blocks) {
    const headingMatch = HEADING_RE.exec(block);
    const body = headingMatch ? headingMatch[1].trim() : block;
    const detected = parseLeadingDate(body);
    if (detected) {
      currentDate = detected;
      if (headingMatch) {
        const rest = body.replace(/^(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}|[a-z]+\s+\d{1,2},?\s+\d{4})[\s:—–-]*/i, '').trim();
        if (!rest) continue;
      }
    }
    if (!body) continue;
    items.push({ source: fileName, author, date: currentDate, kind, text: body, isPrivate: false });
  }

  return items;
}
