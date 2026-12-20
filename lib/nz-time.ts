// The newsroom works in New Zealand time, wherever the editor's laptop is.
// A "wall time" is the value of a datetime-local box: YYYY-MM-DDTHH:mm, read as Auckland time.
const ZONE = 'Pacific/Auckland';

function aucklandParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-NZ', {
    timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value || '';
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), min: get('minute') };
}

/** A stored timestamp shown as Auckland wall time for a datetime-local box. */
export function toAucklandInput(value?: string | Date | null): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const p = aucklandParts(date);
  return `${p.y}-${p.m}-${p.d}T${p.h}:${p.min}`;
}

/** Now, as Auckland wall time. */
export function nowAucklandInput(): string {
  return toAucklandInput(new Date());
}

/** An Auckland wall time from a datetime-local box, as a UTC ISO timestamp. */
export function aucklandInputToISO(value?: string | null): string | null {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map(Number);
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const offsetAt = (utc: number) => {
    const p = aucklandParts(new Date(utc));
    return Date.UTC(+p.y, +p.m - 1, +p.d, +p.h, +p.min) - utc;
  };
  // Two passes so times either side of a daylight-saving change come out right.
  let utc = wall - offsetAt(wall);
  utc = wall - offsetAt(utc);
  return new Date(utc).toISOString();
}
