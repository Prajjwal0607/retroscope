import type { RawEvidenceItem } from './text';

interface IcsDateTime {
  date: string | null;
  time: string | null;
}

/** Unfold RFC 5545 folded ICS lines and normalize line endings. */
function unfoldIcsLines(content: string): string[] {
  return content.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

/** Unescape common ICS text escape sequences. */
function unescapeIcsText(value: string): string {
  return value.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').trim();
}

/** Parse an ICS DTSTART or DTEND value into ISO date and optional HH:MM time. */
function parseIcsDateTime(raw: string): IcsDateTime {
  const value = raw.trim();
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{0,2}Z?)?/.exec(value);
  if (!match) {
    return { date: null, time: null };
  }
  const date = `${match[1]}-${match[2]}-${match[3]}`;
  const time = match[4] && match[5] ? `${match[4]}:${match[5]}` : null;
  return { date, time };
}

/** Parse an ICS calendar string into one evidence item per VEVENT. */
export function parseIcsFile(
  content: string,
  fileName: string,
  author: string,
): RawEvidenceItem[] {
  const lines = unfoldIcsLines(content);
  const items: RawEvidenceItem[] = [];
  let inEvent = false;
  let summary = '';
  let description = '';
  let dtStart: IcsDateTime = { date: null, time: null };
  let dtEnd: IcsDateTime = { date: null, time: null };

  const reset = () => {
    summary = '';
    description = '';
    dtStart = { date: null, time: null };
    dtEnd = { date: null, time: null };
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === 'BEGIN:VEVENT') {
      inEvent = true;
      reset();
      continue;
    }
    if (trimmed === 'END:VEVENT') {
      if (inEvent && (summary || description)) {
        const timeRange =
          dtStart.time && dtEnd.time
            ? ` (${dtStart.time}–${dtEnd.time})`
            : dtStart.time
              ? ` (${dtStart.time})`
              : '';
        const text = `${summary}${timeRange}${description ? ` ${description}` : ''}`.trim();
        items.push({
          source: fileName,
          author,
          date: dtStart.date,
          kind: 'calendar',
          text,
          isPrivate: false,
        });
      }
      inEvent = false;
      continue;
    }
    if (!inEvent) continue;

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const propName = trimmed.slice(0, colonIdx).split(';')[0].toUpperCase();
    const propVal = trimmed.slice(colonIdx + 1);

    if (propName === 'SUMMARY') summary = unescapeIcsText(propVal);
    else if (propName === 'DESCRIPTION') description = unescapeIcsText(propVal);
    else if (propName === 'DTSTART') dtStart = parseIcsDateTime(propVal);
    else if (propName === 'DTEND') dtEnd = parseIcsDateTime(propVal);
  }

  return items;
}
