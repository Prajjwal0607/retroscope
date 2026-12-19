const MONTHS: Record<string, string> = {
  january: '01',
  february: '02',
  march: '03',
  april: '04',
  may: '05',
  june: '06',
  july: '07',
  august: '08',
  september: '09',
  october: '10',
  november: '11',
  december: '12',
};

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})\b/;
const SLASH_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\b/;
const NAMED_RE =
  /^(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2}),?\s+(\d{4})\b/i;

/** Pad a 1- or 2-digit number string to 2 digits. */
function pad2(value: string): string {
  return value.padStart(2, '0');
}

/** Parse a leading date from a string into ISO yyyy-mm-dd, or null if none matches. */
export function parseLeadingDate(raw: string): string | null {
  const trimmed = raw.trim();
  const iso = ISO_RE.exec(trimmed);
  if (iso) {
    return `${iso[1]}-${iso[2]}-${iso[3]}`;
  }
  const slash = SLASH_RE.exec(trimmed);
  if (slash) {
    return `${slash[3]}-${pad2(slash[1])}-${pad2(slash[2])}`;
  }
  const named = NAMED_RE.exec(trimmed);
  if (named) {
    const month = MONTHS[named[1].toLowerCase()];
    if (month) {
      return `${named[3]}-${month}-${pad2(named[2])}`;
    }
  }
  return null;
}
