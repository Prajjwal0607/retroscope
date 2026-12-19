import { MAX_EVIDENCE_ITEMS, MAX_ITEM_CHARS } from '../config';
import type { EvidenceItem, ParseResult, UploadedFile } from '../types';
import { parseCsvFile } from './csv';
import { parseIcsFile } from './ics';
import { createMonthlyRollups } from './rollup';
import { parseTextFile, type RawEvidenceItem } from './text';

type ParserFn = (content: string, fileName: string, author: string) => RawEvidenceItem[];

const PARSER_REGISTRY: Record<string, ParserFn> = {
  md: parseTextFile,
  txt: parseTextFile,
  ics: parseIcsFile,
  csv: parseCsvFile,
};

/** Extract lowercase file extension from a file name. */
function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx === -1 ? '' : fileName.slice(idx + 1).toLowerCase();
}

/** Truncate text to MAX_ITEM_CHARS, adding an ellipsis when shortened. */
function truncateText(text: string): string {
  if (text.length <= MAX_ITEM_CHARS) return text;
  return `${text.slice(0, MAX_ITEM_CHARS - 1)}…`;
}

/** Parse uploaded files into sequentially numbered evidence items, monthly rollups, and warnings. */
export function parseFiles(files: UploadedFile[], contents: string[]): ParseResult {
  const items: EvidenceItem[] = [];
  const warnings: string[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const content = contents[i] ?? '';
    const ext = getExtension(file.name);
    const parser = PARSER_REGISTRY[ext];

    if (!parser) {
      warnings.push(`Unsupported file type for "${file.name}".`);
      continue;
    }

    const rawItems = parser(content, file.name, file.author);
    if (rawItems.length === 0) {
      warnings.push(`No evidence items found in "${file.name}".`);
      continue;
    }

    for (const raw of rawItems) {
      if (items.length >= MAX_EVIDENCE_ITEMS) {
        warnings.push(`Reached limit of ${MAX_EVIDENCE_ITEMS} evidence items; extra items skipped.`);
        const rollups = createMonthlyRollups(items, items.length + 1);
        return { items: [...items, ...rollups], warnings };
      }
      items.push({
        ...raw,
        id: `E${items.length + 1}`,
        text: truncateText(raw.text),
      });
    }
  }

  const rollups = createMonthlyRollups(items, items.length + 1);
  return { items: [...items, ...rollups], warnings };
}
