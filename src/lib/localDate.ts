/**
 * Returns today's date as a local YYYY-MM-DD string.
 *
 * Deliberately NOT `new Date().toISOString().slice(0, 10)` — that converts to
 * UTC first, so anyone in a timezone ahead of UTC (e.g. the Philippines,
 * UTC+8) who logs something between midnight and their UTC offset filing it
 * under YESTERDAY's date instead of today's. Food logged right after waking
 * up is exactly the case this breaks. Every "today" date key in the app uses
 * this helper.
 */
export function todayLocalDate(): string {
  return toLocalDateString(new Date())
}

export function toLocalDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Parses a YYYY-MM-DD (or full ISO) string as a LOCAL calendar date. */
export function parseLocalDate(date: string): Date {
  return new Date(`${date.slice(0, 10)}T00:00:00`)
}

/** Shifts a local YYYY-MM-DD date by whole days. */
export function addDaysLocal(date: string, days: number): string {
  const d = parseLocalDate(date)
  d.setDate(d.getDate() + days)
  return toLocalDateString(d)
}

/**
 * Human date for display: "Thu, Dec 10" (adds the year only when it isn't this
 * year). Raw YYYY-MM-DD strings are storage keys, never UI copy.
 */
export function formatDate(date: string, opts: { weekday?: boolean } = {}): string {
  const d = parseLocalDate(date)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString('en-US', {
    weekday: opts.weekday ? 'short' : undefined,
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
  })
}
