import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { buildWeekDays, startOfWeek } from '../../domain/week'
import { todayLocalDate } from '../../lib/localDate'
import { WorkoutLog } from '../../db/schema'

const LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

/**
 * This week at a glance, under the screen title: one circle per day, filled once
 * that day's workout is logged. Replaces the separate "see this week" card — the
 * whole strip is the link to the week plan.
 */
export function WeekStrip({ logs }: { logs: WorkoutLog[] }) {
  const today = todayLocalDate()
  const days = useMemo(() => {
    const byDate = new Map<string, 'full' | 'minimal' | 'skipped'>()
    for (const l of logs) byDate.set(l.date, l.completed)
    return buildWeekDays({ weekStart: startOfWeek(today), today, workoutLogsByDate: byDate })
  }, [logs, today])

  const done = days.filter((d) => d.loggedCompletion === 'full' || d.loggedCompletion === 'minimal').length

  return (
    <Link
      to="/week"
      aria-label={`See this week: ${done} ${done === 1 ? 'day' : 'days'} logged so far`}
      className="grid grid-cols-7 gap-1 rounded-chip px-1 py-1"
    >
      {days.map((d) => {
        const logged = d.loggedCompletion === 'full' || d.loggedCompletion === 'minimal'
        const dayNum = Number(d.date.slice(8))
        return (
          <span key={d.date} aria-hidden="true" className="flex flex-col items-center gap-1">
            <span className={`text-micro font-bold ${d.isToday ? 'text-ink-900' : 'text-ink-500'}`}>
              {LETTER[d.dayOfWeek]}
            </span>
            <span
              className={`numerals flex h-10 w-10 items-center justify-center rounded-full text-label font-bold ${
                d.loggedCompletion === 'full'
                  ? 'bg-forest text-white'
                  : d.loggedCompletion === 'minimal'
                    ? 'bg-mint text-ink-900'
                    : d.isToday
                      ? 'border-[3px] border-ink-900 bg-white text-ink-900'
                      : 'border-2 border-cream-edge bg-white text-ink-900'
              }`}
            >
              {logged ? <Check size={16} strokeWidth={3} /> : dayNum}
            </span>
          </span>
        )
      })}
    </Link>
  )
}
