export function formatInTimeZone(dateISO: string | Date, timeZone?: string, locale?: string): string {
  try {
    const d = typeof dateISO === 'string' ? new Date(dateISO) : dateISO;
    if (timeZone) return d.toLocaleString(locale || undefined, { timeZone });
    return d.toLocaleString(locale || undefined);
  } catch {
    try {
      const d = new Date(String(dateISO));
      return d.toLocaleString();
    } catch {
      return String(dateISO);
    }
  }
}
