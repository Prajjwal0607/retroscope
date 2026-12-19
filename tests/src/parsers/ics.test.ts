import { describe, expect, it } from 'vitest';
import { parseIcsFile } from '../../../src/parsers/ics';

describe('parseIcsFile', () => {
  it('parses VEVENT blocks with folded lines, date-time, and all-day dates', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'DTSTART;TZID=America/New_York:20260510T193000',
      'DTEND;TZID=America/New_York:20260510T210000',
      'SUMMARY:Late Planning',
      'DESCRIPTION:Discussed Q3 roadmap and',
      '  capacity limits.',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'DTSTART;VALUE=DATE:20260601',
      'DTEND;VALUE=DATE:20260602',
      'SUMMARY:Offsite Day',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const items = parseIcsFile(ics, 'cal.ics', 'Me');
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      date: '2026-05-10',
      kind: 'calendar',
      text: 'Late Planning (19:30–21:00) Discussed Q3 roadmap and capacity limits.',
    });
    expect(items[1]).toMatchObject({
      date: '2026-06-01',
      kind: 'calendar',
      text: 'Offsite Day',
    });
  });
});
