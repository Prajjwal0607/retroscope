import type { ProfileConfig } from '../types';

export const workProfile: ProfileConfig = {
  id: 'work',
  label: 'Work',
  description: '1:1s, project logs, calendars, and tasks',
  findingsFocus:
    'Focus on concrete achievements with proof, signs of overload or late meetings, professional growth, and claims without evidence.',
  storyAudiences: [
    {
      id: 'private',
      label: 'Private (Personal Notes)',
      instructions: 'Write a candid, unfiltered work reflection for your private notes.',
    },
    {
      id: 'manager',
      label: 'Self-review for my manager',
      instructions: 'Write an evidence-backed self-review for your manager highlighting measurable impact, growth, and scope.',
    },
    {
      id: 'linkedin',
      label: 'Public Portfolio',
      instructions: 'Write a crisp, professional summary of key projects and lessons learned for a public audience.',
    },
  ],
  sampleQuestions: [
    'What are my strongest achievements backed by evidence?',
    'Which months had the highest meeting load or late calls?',
    'Which goals or claims lack supporting proof?',
  ],
};
