export const TASKS = ['findings', 'ask', 'challenge', 'plan', 'story', 'audit'] as const;

export type TaskName = (typeof TASKS)[number];
