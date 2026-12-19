import type { ProfileId } from './types';

export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_FILES = 20;
export const MAX_EVIDENCE_ITEMS = 800;
export const MAX_ITEM_CHARS = 300;
export const MAX_FINDINGS_PROMPT_CHARS = 60_000;
export const SAVE_DEBOUNCE_MS = 300;
export const THIN_EVIDENCE_THRESHOLD = 3;
export const LATE_HOUR = 19;
export const DEFAULT_AUTHOR = 'Me';

export const NEGATIVE_WORDS: readonly string[] = [
  'tired',
  'exhausted',
  'drained',
  'stressed',
  'burnout',
  'overwhelmed',
  'anxious',
  'frustrated',
];

export const PROFILE_OPTIONS: ReadonlyArray<{
  id: ProfileId;
  label: string;
  description: string;
}> = [
  { id: 'personal', label: 'Personal', description: 'Journals, calendars, and personal notes' },
  { id: 'work', label: 'Work', description: '1:1s, project logs, calendars, and tasks' },
  { id: 'team', label: 'Team', description: 'Retros, incident logs, and shared calendars' },
  { id: 'money', label: 'Money', description: 'Expenses, invoices, and financial notes' },
];
