import type { ProfileConfig } from '../types';

export const personalProfile: ProfileConfig = {
  id: 'personal',
  label: 'Personal',
  description: 'Journals, calendars, and personal notes',
  findingsFocus:
    'Focus on energy levels, health habits, relationships, money stress, and key turning points across the year.',
  storyAudiences: [
    {
      id: 'private',
      label: 'Private (Personal Archive)',
      instructions: 'Write an honest, unfiltered reflection for your private archive; all evidence may be included.',
    },
    {
      id: 'self',
      label: 'Future Me',
      instructions: 'Write an honest, warm, grounded letter to yourself about what this year taught you.',
    },
    {
      id: 'friends',
      label: 'Close Friends',
      instructions: 'Write a candid, relatable year-in-review for close friends without oversharing private details.',
    },
  ],
  sampleQuestions: [
    'Which months drained me most, and why?',
    'What health or energy habits actually stuck?',
    'Where did money stress show up in my calendar or notes?',
  ],
};
