import type { ProfileConfig } from '../types';

export const teamProfile: ProfileConfig = {
  id: 'team',
  label: 'Team',
  description: 'Retros, incident logs, and shared calendars',
  findingsFocus:
    'Focus on delivery pace, recurring retro issues, incidents, workload distribution by person, and places where team members disagree.',
  storyAudiences: [
    {
      id: 'private',
      label: 'Private (Internal Draft)',
      instructions: 'Write a candid internal draft including sensitive notes.',
    },
    {
      id: 'team-retro',
      label: 'Team Year-End Retro',
      instructions: 'Write a balanced, blameless summary for the team covering wins, friction, and shared lessons.',
    },
    {
      id: 'leadership',
      label: 'Public / Leadership Update',
      instructions: 'Write a concise executive summary of delivery, reliability, and capacity constraints.',
    },
  ],
  sampleQuestions: [
    'Where do team members disagree in retros or notes?',
    'Which recurring retro issues were never resolved?',
    'Who carried the heaviest incident or meeting load?',
  ],
};
