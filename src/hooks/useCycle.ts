import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { CycleLog } from '../db/schema'
import {
  currentCycleDay,
  cycleDayOn,
  forecastNextPeriod,
  detectPhase,
  learnAvgCycleLength,
  learnAvgPeriodLength,
  derivePeriodStartDates,
  endPeriodOn,
  removePeriod,
  startPeriod,
  CyclePhase,
  DEFAULT_PERIOD_LENGTH,
} from '../domain/cycle'
import { todayLocalDate } from '../lib/localDate'

const EMPTY: CycleLog = {
  id: 'default',
  periodStartDates: [],
  periodDays: [],
  avgCycleLength: 28,
  avgPeriodLength: DEFAULT_PERIOD_LENGTH,
  symptomsByDate: {},
}

/**
 * Recomputes every derived cycle value from the raw logged days, so a single
 * tap on the calendar flows all the way through to the workout plan: period days
 * -> period starts -> avg cycle/period length -> cycle day -> phase -> the
 * cycle-phase modifiers the Workout Player and Week view apply.
 */
function recompute(log: CycleLog, periodDays: string[], today: string): CycleLog {
  const periodStartDates = derivePeriodStartDates(periodDays)
  return {
    ...log,
    periodDays,
    periodStartDates,
    avgCycleLength: learnAvgCycleLength(periodStartDates),
    avgPeriodLength: learnAvgPeriodLength(periodDays, today),
  }
}

export function useCycle() {
  const cycleLog = useLiveQuery(() => db.cycleLog.get('default'), [])

  // Records written before day-level logging existed only have start dates; treat
  // each as a single logged day so nothing is lost when she next taps the calendar.
  const periodDays = cycleLog?.periodDays ?? cycleLog?.periodStartDates ?? []

  async function setPeriodDays(next: string[]) {
    const base = cycleLog ?? EMPTY
    await db.cycleLog.put(recompute(base, [...new Set(next)].sort(), todayLocalDate()))
  }

  /** She marks the day her period started; her usual length is filled in. */
  async function startPeriodOn(date: string) {
    await setPeriodDays(startPeriod(periodDays, date, avgPeriodLengthNow()))
  }

  /** Adds one day to the end (or start) of the neighbouring period. */
  async function addPeriodDay(date: string) {
    await setPeriodDays([...periodDays, date])
  }

  async function endPeriodOnDate(date: string) {
    await setPeriodDays(endPeriodOn(periodDays, date))
  }

  async function removePeriodContaining(date: string) {
    await setPeriodDays(removePeriod(periodDays, date))
  }

  function avgPeriodLengthNow() {
    return cycleLog?.avgPeriodLength ?? DEFAULT_PERIOD_LENGTH
  }

  /** Marks or unmarks a single day as a bleed day. */
  async function togglePeriodDay(date: string) {
    const next = periodDays.includes(date)
      ? periodDays.filter((d) => d !== date)
      : [...periodDays, date]
    await setPeriodDays(next)
  }

  /** Kept for the "log a start date" entry point, now expressed as day logging. */
  async function logPeriodStart(date: string) {
    if (periodDays.includes(date)) return
    await setPeriodDays([...periodDays, date])
  }

  async function setSymptoms(date: string, symptoms: string[]) {
    const base = cycleLog ?? EMPTY
    const symptomsByDate = { ...base.symptomsByDate }
    if (symptoms.length > 0) symptomsByDate[date] = symptoms
    else delete symptomsByDate[date]
    await db.cycleLog.put({ ...base, periodDays, symptomsByDate })
  }

  async function setPhaseOverride(phase: CyclePhase | null) {
    const base = cycleLog ?? EMPTY
    await db.cycleLog.put({
      ...base,
      periodDays,
      phaseOverride: phase ? { date: todayLocalDate(), phase } : undefined,
    })
  }

  const lastPeriodStart = cycleLog?.periodStartDates[cycleLog.periodStartDates.length - 1]
  const today = todayLocalDate()
  const avgCycleLength = cycleLog?.avgCycleLength ?? 28
  const avgPeriodLength = cycleLog?.avgPeriodLength ?? DEFAULT_PERIOD_LENGTH

  const rawCycleDay = lastPeriodStart ? currentCycleDay(lastPeriodStart, today) : undefined
  // Two weeks past the expected period with nothing logged almost always means she
  // stopped logging, not a 45-day luteal phase. Rather than pin her plan to "luteal"
  // indefinitely, fall back to projecting forward from her average (and say so).
  const isEstimated = rawCycleDay != null && rawCycleDay > Math.round(avgCycleLength) + 14
  const cycleDay =
    rawCycleDay != null && isEstimated && lastPeriodStart
      ? cycleDayOn(lastPeriodStart, today, avgCycleLength)
      : rawCycleDay
  const detectedPhase = cycleDay
    ? detectPhase(cycleDay, avgCycleLength, avgPeriodLength)
    : undefined

  // An override only stands for the day it was set — the cycle keeps moving, and a
  // stale override silently steering next week's plan would be worse than none.
  const override =
    cycleLog?.phaseOverride?.date === today ? cycleLog.phaseOverride.phase : undefined
  const phase = override ?? detectedPhase

  const forecast = lastPeriodStart ? forecastNextPeriod(lastPeriodStart, today, avgCycleLength) : undefined
  /** What the workout modifiers need to tell early from late luteal. */
  const cycleContext = cycleDay ? { cycleDay, cycleLength: avgCycleLength } : undefined

  return {
    cycleLog,
    cycleDay,
    /** True when the phase is projected because logging stopped, not measured. */
    isEstimated,
    forecast,
    cycleContext,
    phase,
    detectedPhase,
    isPhaseOverridden: override != null,
    periodDays,
    avgCycleLength,
    avgPeriodLength,
    symptomsByDate: cycleLog?.symptomsByDate ?? {},
    logPeriodStart,
    togglePeriodDay,
    startPeriodOn,
    /** Puts back an earlier set of period days (undo). */
    restorePeriodDays: setPeriodDays,
    addPeriodDay,
    endPeriodOnDate,
    removePeriodContaining,
    setSymptoms,
    setPhaseOverride,
  }
}
