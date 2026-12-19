import { describe, expect, it } from 'vitest';
import { computeMonthlyMetrics, summariseMetrics } from '../../../src/metrics/monthly';
import type { EvidenceItem } from '../../../src/types';

describe('computeMonthlyMetrics', () => {
  it('computes meetingHours, lateEvents, spend, income, incidents, and negativeWords', () => {
    const items: EvidenceItem[] = [
      {
        id: 'E1',
        source: 'cal.ics',
        author: 'Me',
        date: '2026-04-05',
        kind: 'calendar',
        text: 'Evening sync (19:30–21:00) felt drained',
        isPrivate: false,
      },
      {
        id: 'E2',
        source: 'expenses.csv',
        author: 'Me',
        date: '2026-04-06',
        kind: 'csv',
        text: 'date: 2026-04-06; category: expense; amount: -120.50',
        isPrivate: false,
      },
      {
        id: 'E3',
        source: 'invoices.csv',
        author: 'Me',
        date: '2026-04-10',
        kind: 'csv',
        text: 'invoice_date: 2026-04-10; amount: 2500',
        isPrivate: false,
      },
      {
        id: 'E4',
        source: 'incidents-q2.csv',
        author: 'Alex',
        date: '2026-04-12',
        kind: 'csv',
        text: 'date: 2026-04-12; title: API outage; note: team exhausted and stressed',
        isPrivate: false,
      },
    ];

    const metrics = computeMonthlyMetrics(items);
    expect(metrics).toHaveLength(2);

    const alex = metrics.find((m) => m.author === 'Alex');
    expect(alex).toMatchObject({
      month: '2026-04',
      incidents: 1,
      negativeWords: 2,
    });

    const me = metrics.find((m) => m.author === 'Me');
    expect(me).toMatchObject({
      month: '2026-04',
      entries: 3,
      events: 1,
      meetingHours: 1.5,
      lateEvents: 1,
      spend: 120.5,
      income: 2500,
      negativeWords: 1,
    });

    const summary = summariseMetrics(metrics);
    expect(summary).toContain('2026-04 (Me):');
    expect(summary).toContain('meetingHours=1.5');
  });
});
