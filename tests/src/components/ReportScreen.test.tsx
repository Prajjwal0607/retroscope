import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { ReportScreen, buildReportData, reportToMarkdown } from '../../../src/components/report';
import type { EvidenceItem, Finding } from '../../../src/types';

const evidence: EvidenceItem[] = [
  { id: 'E1', source: 'log.csv', author: 'Sam', date: '2026-01-04', kind: 'csv', text: 'spend: 120; felt stressed', isPrivate: false },
  { id: 'E2', source: 'log.csv', author: 'Priya', date: '2026-01-20', kind: 'csv', text: 'I will document runbooks', isPrivate: true },
  { id: 'E3', source: 'journal.md', author: 'Sam', date: '2026-02-02', kind: 'journal', text: 'Tired and overwhelmed', isPrivate: false },
];

const findings: Finding[] = [
  {
    id: 'F1',
    title: 'Strain peaks early',
    summary: 'Stress words cluster in January.',
    type: 'pattern',
    evidenceIds: ['E1', 'E3'],
    authors: ['Sam'],
    confidence: 'thin',
    caveat: 'Only 2 items.',
    months: ['2026-01'],
    isPrivate: false,
  },
];

describe('buildReportData', () => {
  it('aggregates months, authors, confidence and takeaways in code', () => {
    const data = buildReportData(evidence, findings, []);
    expect(data.evidenceCount).toBe(3);
    expect(data.privateCount).toBe(1);
    expect(data.months.map((m) => m.month)).toEqual(['2026-01', '2026-02']);
    expect(data.activity.map((d) => d.value)).toEqual([2, 1]);
    expect(data.authors[0]).toEqual({ label: 'Sam', value: 2 });
    expect(data.confidence).toEqual({ high: 0, medium: 0, thin: 1 });
    expect(data.dateRange).toEqual({ from: '2026-01-04', to: '2026-02-02' });
    expect(reportToMarkdown(data, 'Team')).toContain('| Jan 2026 | 2 |');
  });
});

describe('ReportScreen', () => {
  it('renders KPI tiles and charts and passes axe checks', async () => {
    const { container } = render(<ReportScreen profile="team" evidence={evidence} findings={findings} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Report' })).toBeInTheDocument();
    expect(screen.getByText('Evidence items')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /evidence entries per month/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download report' })).toBeInTheDocument();
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('shows an empty state without evidence', () => {
    render(<ReportScreen profile="personal" evidence={[]} findings={[]} />);
    expect(screen.getByText('No evidence yet')).toBeInTheDocument();
  });
});
