/**
 * Converts a server ISO timestamp into the browser-local format expected by
 * <input type="datetime-local">. The input intentionally has no timezone.
 */
export function isoToLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}
