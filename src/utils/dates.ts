const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Date N days from today as YYYY-MM-DD (UTC). Negative N goes into the past. */
export function isoDateFromToday(days: number): string {
  return new Date(Date.now() + days * MS_PER_DAY).toISOString().slice(0, 10);
}
