import { describe, expect, it } from 'vitest';
import { parseCsvFile } from '../../../src/parsers/csv';

describe('parseCsvFile', () => {
  it('detects date column and formats row text', () => {
    const csv = 'invoice_date,client,amount\n2026-02-14,Acme,1200\n';
    const items = parseCsvFile(csv, 'invoices.csv', 'Me');
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      date: '2026-02-14',
      kind: 'csv',
      text: 'invoice_date: 2026-02-14; client: Acme; amount: 1200',
    });
  });

  it('handles CSV with no date column by setting date to null', () => {
    const csv = 'task,status,owner\nShip v1,done,Sam\n';
    const items = parseCsvFile(csv, 'tasks.csv', 'Sam');
    expect(items).toHaveLength(1);
    expect(items[0].date).toBeNull();
    expect(items[0].text).toBe('task: Ship v1; status: done; owner: Sam');
  });
});
