/** The days in a row up to today, or up to yesterday while today is still open. A run that was broken since is over. */
export function daysInARow(days: number, last: string, now: Date = new Date()): number {
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  // The days are stored in the reader's own time zone, and as text they sort like dates.
  return last >= yesterday.toLocaleDateString("en-CA") ? days : 0;
}
