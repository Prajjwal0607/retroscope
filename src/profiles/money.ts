import type { ProfileConfig } from '../types';

export const moneyProfile: ProfileConfig = {
  id: 'money',
  label: 'Money',
  description: 'Expenses, invoices, and financial notes',
  findingsFocus:
    'Focus on income by client, time spent vs revenue earned, slow payers, spending spikes, and promises or negotiations about rates.',
  storyAudiences: [
    {
      id: 'private',
      label: 'Private (Full Ledger)',
      instructions: 'Write a complete private financial reflection including sensitive figures.',
    },
    {
      id: 'accountant',
      label: 'Accountant / Financial Summary',
      instructions: 'Write a clear, factual summary of revenue, expenses, and cashflow patterns for the year.',
    },
    {
      id: 'partner',
      label: 'Public / Partner Overview',
      instructions:
        'Write a practical overview of client profitability, rate changes, and spending priorities. Hide exact currency amounts and figures; describe trends and ratios instead.',
    },
  ],
  sampleQuestions: [
    'Which clients brought in the most income vs effort?',
    'When did spending spike, and what drove it?',
    'Which invoices were paid late or had rate promises broken?',
  ],
};
