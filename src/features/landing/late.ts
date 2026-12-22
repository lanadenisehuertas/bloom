import {
  DEFAULT_PERIOD_LENGTH,
  currentCycleDay,
  detectPhase,
  forecastNextPeriod,
  learnAvgCycleLength,
  startPeriod,
} from '../../domain/cycle'
import { monthKey } from '../../domain/month'
import { addDaysLocal as shift, todayLocalDate } from '../../lib/localDate'
import { CYCLE_DAYS } from './phases'

/** A made-up person: two 28-day cycles behind them, and a period expected on the
 *  8th. Every sentence, colour and number below comes from the app's own rules. */
export function lateSample(late: number, started: boolean) {
  const month = monthKey(todayLocalDate())
  const expected = `${month}-08`
  const today = shift(expected, late)
  const lastStart = shift(expected, -CYCLE_DAYS)
  const starts = [shift(lastStart, -2 * CYCLE_DAYS), shift(lastStart, -CYCLE_DAYS), lastStart]
  if (started) starts.push(today)
  const periodDays = starts.reduce<string[]>((all, s) => startPeriod(all, s, DEFAULT_PERIOD_LENGTH), [])
  const average = learnAvgCycleLength(starts)
  const latest = starts[starts.length - 1]
  const cycleDay = currentCycleDay(latest, today)
  const phase = detectPhase(cycleDay, average, DEFAULT_PERIOD_LENGTH)
  const forecast = forecastNextPeriod(latest, today, average)
  return { month, expected, today, periodDays, average, cycleDay, phase, forecast }
}
