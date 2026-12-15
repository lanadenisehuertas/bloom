export type CyclePhase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal'

const MS_PER_DAY = 24 * 60 * 60 * 1000

export const DEFAULT_PERIOD_LENGTH = 5

export function detectPhase(
  cycleDay: number,
  cycleLength: number = 28,
  periodLength: number = DEFAULT_PERIOD_LENGTH
): CyclePhase {
  // Luteal-phase length is relatively constant (~14 days) across different cycle
  // lengths, while the follicular phase is what varies, so ovulation day scales
  // with the actual cycle length instead of being a fixed day count.
  // Rounded: a learned average like 28.5 would otherwise put ovulation on day
  // 14.5, which no whole cycle day ever equals, so ovulation was never detected.
  const ovulationDay = Math.round(cycleLength - 14)
  // Menstrual runs as long as she actually bleeds, learned from her logged period
  // days — a 7-day period shouldn't be told it's "follicular, push harder" on day 6.
  if (cycleDay <= periodLength) return 'menstrual'
  if (cycleDay < ovulationDay) return 'follicular'
  if (cycleDay === ovulationDay) return 'ovulation'
  return 'luteal'
}

export function currentCycleDay(lastPeriodStartDate: string, today: string): number {
  const start = new Date(lastPeriodStartDate).getTime()
  const now = new Date(today).getTime()
  return Math.floor((now - start) / MS_PER_DAY) + 1
}

/**
 * Projects which phase a FUTURE date will fall in, given the last known period
 * start and the learned average cycle length. Used by the weekly/dashboard
 * preview — it's explicitly a projection (best guess from history), not a
 * measurement, and always adjusts as newer period-start data comes in since it's
 * recomputed from `avgCycleLength`/`periodStartDates` each time, never cached.
 *
 * `currentCycleDay` returns a raw day count that isn't bounded to one cycle
 * (e.g. day 30 of a 28-day cycle), so this wraps it back into range before
 * calling `detectPhase` — otherwise a date far enough out would be miscounted
 * as an impossibly long luteal phase instead of wrapping to the next period.
 */
/** Cycle day (1..length) a date falls on, wrapping into future cycles. */
export function cycleDayOn(lastPeriodStartDate: string, date: string, avgCycleLength: number): number {
  const len = Math.round(avgCycleLength)
  const rawDay = currentCycleDay(lastPeriodStartDate, date)
  return ((((rawDay - 1) % len) + len) % len) + 1
}

export function projectCyclePhase(
  lastPeriodStartDate: string,
  targetDate: string,
  avgCycleLength: number,
  avgPeriodLength: number = DEFAULT_PERIOD_LENGTH
): CyclePhase {
  const rawDay = currentCycleDay(lastPeriodStartDate, targetDate)
  const wrappedDay = ((((rawDay - 1) % avgCycleLength) + avgCycleLength) % avgCycleLength) + 1
  return detectPhase(wrappedDay, avgCycleLength, avgPeriodLength)
}

/**
 * Groups individually-logged bleed days into contiguous runs (one run = one period).
 * This is what lets the Cycle tab be a tap-the-day tracker rather than a
 * "type your start date" form: she marks the days she actually bleeds, and the
 * cycle boundaries fall out of the data instead of being declared up front.
 */
export function groupPeriodRuns(periodDays: string[]): string[][] {
  if (periodDays.length === 0) return []
  const sorted = [...new Set(periodDays)].sort()
  const runs: string[][] = [[sorted[0]]]

  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00`).getTime()
    const curr = new Date(`${sorted[i]}T00:00:00`).getTime()
    const isNextDay = Math.round((curr - prev) / MS_PER_DAY) === 1
    if (isNextDay) runs[runs.length - 1].push(sorted[i])
    else runs.push([sorted[i]])
  }

  return runs
}

/** The first day of each contiguous run — i.e. the start date of each period. */
export function derivePeriodStartDates(periodDays: string[]): string[] {
  return groupPeriodRuns(periodDays).map((run) => run[0])
}

/**
 * Her real average period length, learned from logged runs. The most recent run is
 * excluded when it may still be in progress (i.e. it includes today), so a period
 * logged on its first day doesn't drag the average down to 1. Mirrors
 * `learnAvgCycleLength`'s own caution: at least 2 completed runs are required before
 * trusting the learned value at all — a single logged day (retroactive or not) is
 * too little evidence to declare "your period is 1 day" and reclassify tomorrow as
 * follicular; it takes the default until a real pattern has actually been observed.
 */
export function learnAvgPeriodLength(periodDays: string[], today?: string): number {
  const runs = groupPeriodRuns(periodDays)
  // A run that reaches today or later is still in progress (or auto-filled ahead
  // of time), so its length isn't known yet.
  const complete = today ? runs.filter((run) => run[run.length - 1] < today) : runs
  if (complete.length < 2) return DEFAULT_PERIOD_LENGTH
  const total = complete.reduce((sum, run) => sum + run.length, 0)
  return Math.round(total / complete.length)
}

/** Gaps outside this range are almost always logging artefacts, not cycles: a
 *  forgotten period shows up as a ~56-day gap, a split period as a ~3-day one. */
const PLAUSIBLE_CYCLE_DAYS = { min: 18, max: 45 }
/** Only recent cycles count, so the average follows her body as it changes. */
const RECENT_CYCLES = 6

export function learnAvgCycleLength(periodStartDates: string[]): number {
  if (periodStartDates.length < 2) return 28
  const sorted = [...periodStartDates].sort()
  const gaps: number[] = []
  for (let i = 1; i < sorted.length; i++) {
    const gap = Math.round(
      (new Date(sorted[i]).getTime() - new Date(sorted[i - 1]).getTime()) / MS_PER_DAY
    )
    if (gap >= PLAUSIBLE_CYCLE_DAYS.min && gap <= PLAUSIBLE_CYCLE_DAYS.max) gaps.push(gap)
  }
  const recent = gaps.slice(-RECENT_CYCLES)
  if (recent.length === 0) return 28
  return recent.reduce((a, b) => a + b, 0) / recent.length
}

/** Late luteal: the last week before the next period, when PMS fatigue and lower
 *  heat tolerance typically show up. Early luteal trains much like follicular. */
export function isLateLuteal(cycleDay: number, cycleLength: number): boolean {
  return cycleDay > Math.round(cycleLength) - 7
}

export interface CycleForecast {
  /** Expected start of the next period (local YYYY-MM-DD). */
  nextPeriodDate: string
  /** Days from today until then; negative once the period is late. */
  daysUntilNextPeriod: number
  /** More than 3 days past the expected start with no new period logged. */
  isLate: boolean
}

/** Where today sits relative to the next expected period. Shown as a prediction,
 *  and re-derived from her logged history every time it changes. */
export function forecastNextPeriod(lastPeriodStartDate: string, today: string, avgCycleLength: number): CycleForecast {
  const start = new Date(`${lastPeriodStartDate}T00:00:00`)
  const next = new Date(start)
  next.setDate(start.getDate() + Math.round(avgCycleLength))
  const nextPeriodDate = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
  const daysUntilNextPeriod = Math.round(
    (next.getTime() - new Date(`${today}T00:00:00`).getTime()) / MS_PER_DAY
  )
  return { nextPeriodDate, daysUntilNextPeriod, isLate: daysUntilNextPeriod < -3 }
}


/* ---------------------------------------------------------------------------
   Period editing, period-tracker style: she marks the day it STARTED and her
   usual length is filled in for her; she then extends it a day at a time if it
   runs over, or ends it early. Phases follow from these days automatically.
   --------------------------------------------------------------------------- */

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00`)
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** The logged run (one period) a date belongs to, if any. */
export function periodRunContaining(periodDays: string[], date: string): string[] | undefined {
  return groupPeriodRuns(periodDays).find((run) => run.includes(date))
}

/** Whether a non-period date sits right after (or right before) a logged period,
 *  so marking it means "my period ran a day longer", not "a new period started". */
export function adjacentRun(periodDays: string[], date: string): 'after' | 'before' | null {
  const set = new Set(periodDays)
  if (set.has(date)) return null
  if (set.has(shiftDate(date, -1))) return 'after'
  if (set.has(shiftDate(date, 1))) return 'before'
  return null
}

/** Starts a period on `start` and fills her usual length after it. Days already
 *  logged are kept; the fill stops early if it would run into a later period. */
export function startPeriod(periodDays: string[], start: string, length: number): string[] {
  const set = new Set(periodDays)
  const days = Math.max(1, Math.round(length))
  set.add(start)
  for (let i = 1; i < days; i++) {
    const d = shiftDate(start, i)
    if (set.has(d)) break
    set.add(d)
  }
  return [...set].sort()
}

/** Ends the period containing `date` on that date (drops the days after it). */
export function endPeriodOn(periodDays: string[], date: string): string[] {
  const run = periodRunContaining(periodDays, date)
  if (!run) return periodDays
  const drop = new Set(run.filter((d) => d > date))
  return periodDays.filter((d) => !drop.has(d))
}

/** Removes the whole period that `date` belongs to — for a mis-logged start. */
export function removePeriod(periodDays: string[], date: string): string[] {
  const run = new Set(periodRunContaining(periodDays, date) ?? [])
  return periodDays.filter((d) => !run.has(d))
}

export interface DayPhase {
  phase: CyclePhase
  /** logged: a day she marked. history: inside a finished cycle, from its real
   *  length. current: the cycle she's in now. predicted: a future cycle. */
  kind: 'logged' | 'history' | 'current' | 'predicted'
  /** True for a predicted (future, not yet logged) period day. */
  predictedPeriod: boolean
}

/**
 * The phase of any calendar date, the way period trackers model it:
 * - a logged bleed day is menstrual, full stop;
 * - a date inside a finished cycle uses THAT cycle's real length (gap to the next
 *   start), so history isn't redrawn from today's average;
 * - the current cycle counts from the latest start;
 * - future cycles repeat her average. If the period is late, the next predicted
 *   start slides to tomorrow, a day at a time, instead of being painted in the
 *   past — until two weeks late, when the data is treated as stale and the
 *   average simply repeats from the last start.
 */
export function phaseOnDate(
  date: string,
  periodDays: string[],
  avgCycleLength: number,
  avgPeriodLength: number,
  today: string
): DayPhase | null {
  if (periodDays.includes(date)) return { phase: 'menstrual', kind: 'logged', predictedPeriod: false }
  const starts = derivePeriodStartDates(periodDays)
  if (starts.length === 0) return null
  const len = Math.max(1, Math.round(avgCycleLength))

  // Inside a finished cycle: use that cycle's actual length.
  for (let i = starts.length - 2; i >= 0; i--) {
    if (date >= starts[i] && date < starts[i + 1]) {
      const cycleLen = currentCycleDay(starts[i], starts[i + 1]) - 1
      const day = currentCycleDay(starts[i], date)
      return { phase: detectPhase(day, cycleLen, avgPeriodLength), kind: 'history', predictedPeriod: false }
    }
  }

  const last = starts[starts.length - 1]
  if (date < starts[0]) return null

  const expectedNext = shiftDate(last, len)
  const daysLate = currentCycleDay(expectedNext, today) - 1
  const stale = daysLate > 14
  // Late (but not stale): the next period is predicted for tomorrow, not the past.
  const nextStart = !stale && expectedNext <= today ? shiftDate(today, 1) : expectedNext

  if (stale || date < nextStart) {
    const day = stale ? cycleDayOn(last, date, avgCycleLength) : currentCycleDay(last, date)
    const phase = detectPhase(day, stale ? avgCycleLength : Math.max(avgCycleLength, day), avgPeriodLength)
    const predictedPeriod = stale && phase === 'menstrual' && date > today
    return { phase, kind: date > today ? 'predicted' : 'current', predictedPeriod }
  }

  const day = cycleDayOn(nextStart, date, avgCycleLength)
  const phase = detectPhase(day, avgCycleLength, avgPeriodLength)
  return { phase, kind: 'predicted', predictedPeriod: phase === 'menstrual' }
}
