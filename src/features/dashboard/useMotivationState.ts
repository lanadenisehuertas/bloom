import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db'
import { computeStreak } from '../../domain/motivation'
import { checkMissedWorkouts } from '../../domain/adaptiveRecalc'
import { getScheduledDay } from '../../data/workoutProgram'
import { useSettings } from '../../hooks/useSettings'
import { useProfile } from '../../hooks/useProfile'
import { addDaysLocal, parseLocalDate, todayLocalDate, toLocalDateString } from '../../lib/localDate'

const REAL_WORKOUT_DAY_IDS = new Set(['A', 'B', 'C', 'D'])

function startOfWeek(date: string): string {
  return addDaysLocal(date, -parseLocalDate(date).getDay())
}

function datesBetween(start: string, endExclusive: string): string[] {
  const dates: string[] = []
  for (let d = start; d < endExclusive; d = addDaysLocal(d, 1)) dates.push(d)
  return dates
}

export function useMotivationState() {
  const logs = useLiveQuery(() => db.workoutLogs.toArray(), []) ?? []
  const { settings } = useSettings()
  const { profile } = useProfile()

  // computeStreak's contract (see src/domain/motivation.ts) requires that whatever
  // tracks "grace days used" derive that count the same way computeStreak itself does
  // (by walking history top-down), not from an independently-incremented counter, or
  // the two drift out of sync. `settings.graceDaysUsedThisMonth` is never incremented
  // anywhere in this codebase, so `graceDaysAvailable - graceDaysUsedThisMonth` is
  // always just `graceDaysAvailable` today. That's consistent (both read as "nothing
  // spent yet") but only because nothing spends it — a future settings-writer that
  // increments graceDaysUsedThisMonth independently of this walk would violate the
  // contract and desync the two counts.
  const streak = computeStreak(
    logs.map((l) => ({ date: l.date, completed: l.completed })),
    settings.graceDaysAvailable - settings.graceDaysUsedThisMonth
  )

  const today = todayLocalDate()
  const thisWeekStart = startOfWeek(today)
  // Clamp the range to never start before the user's profile was created — a
  // mid-week signup shouldn't have days before the app was even installed
  // counted as "missed" real workout days.
  const profileCreatedDate = profile?.createdAt ? toLocalDateString(new Date(profile.createdAt)) : undefined
  const rangeStart =
    profileCreatedDate && profileCreatedDate > thisWeekStart ? profileCreatedDate : thisWeekStart
  const loggedDates = new Set(logs.map((l) => l.date))

  // "Missed" is derived from the schedule vs. what's actually logged, rather than
  // from an explicit 'skipped' marker — nothing in this app's write path (see
  // useWorkoutLog.ts's logWorkout, the only writer) ever produces a 'skipped' row.
  // A day the user simply never opens the app leaves no row at all, so we detect
  // that absence directly: for each past day this week that was scheduled as a
  // real workout (A/B/C/D, not recovery/rest), no logged entry means it was missed.
  const missedThisWeek = datesBetween(rangeStart, today).filter((date) => {
    const dayOfWeek = parseLocalDate(date).getDay()
    const scheduledDay = getScheduledDay(dayOfWeek)
    return REAL_WORKOUT_DAY_IDS.has(scheduledDay.id) && !loggedDates.has(date)
  }).length

  const downshiftRecommended = checkMissedWorkouts(missedThisWeek)

  return { streak, downshiftRecommended }
}
