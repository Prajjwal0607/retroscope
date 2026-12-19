export interface LeakItem {
  sentence: string;
  privateItemId: string;
}

/** Remove leaked sentences from story markdown and report how many were removed. */
export function removeLeakedSentences(
  markdown: string,
  leaks: ReadonlyArray<LeakItem>,
): { markdown: string; removedCount: number } {
  let updated = markdown;
  let removedCount = 0;

  for (const leak of leaks) {
    const needle = leak.sentence.trim();
    if (!needle) continue;
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\s*${escaped}\\s*`, 'gi');
    if (re.test(updated)) {
      updated = updated.replace(re, ' ');
      removedCount += 1;
    }
  }

  const cleaned = updated
    .split('\n')
    .map((line) => line.replace(/\s{2,}/g, ' ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { markdown: cleaned, removedCount };
}
