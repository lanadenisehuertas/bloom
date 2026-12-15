import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { Pill } from '../../components/Pill'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { TONE_MUTED } from '../../components/tones'
import {
  Anchor,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  Flame,
  Utensils,
} from 'lucide-react'
import { useProfile } from '../../hooks/useProfile'
import { useSettings } from '../../hooks/useSettings'
import { useCycle } from '../../hooks/useCycle'
import { useWorkoutLog } from '../../hooks/useWorkoutLog'
import { useMotivationState } from '../dashboard/useMotivationState'
import { useWellbeingState } from '../../hooks/useWellbeingState'
import { applyCyclePhaseModifier, resolveExerciseId } from '../../domain/workoutProgram'
import { buildWeekDays, startOfWeek, addWeeks, WeekDayInfo } from '../../domain/week'
import { formatDate, todayLocalDate } from '../../lib/localDate'
import { useTargets } from '../../hooks/useTargets'
import { CyclePhase, cycleDayOn } from '../../domain/cycle'
import { getExercise } from '../../data/exercises'


const PHASE_LABEL: Record<CyclePhase, string> = {
  menstrual: 'Period (projected)',
  follicular: 'Follicular (projected)',
  ovulation: 'Ovulation (projected)',
  luteal: 'Luteal (projected)',
}

function formatWeekRange(weekStart: string): string {
  const start = new Date(`${weekStart}T00:00:00`)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  const fmt = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  return `${fmt(start)} – ${fmt(end)}`
}

function guidanceLine(
  day: WeekDayInfo,
  jointPainFlagged: boolean,
  lowEnergyFlagged: boolean,
  cycle?: { lastPeriodStartDate: string; cycleLength: number }
): string | null {
  const modifier = day.projectedPhase
    ? applyCyclePhaseModifier(
        day.scheduledDay,
        day.projectedPhase,
        cycle
          ? { cycleDay: cycleDayOn(cycle.lastPeriodStartDate, day.date, cycle.cycleLength), cycleLength: cycle.cycleLength }
          : undefined
      )
    : null

  const lines: string[] = []
  if (modifier?.lowerBarMessage) lines.push(modifier.lowerBarMessage)
  else if (modifier?.nudgeProgressiveOverload) lines.push('Good week to nudge a little heavier, if it feels right.')
  else if (modifier?.testDay) lines.push('Energy tends to peak now — a fine day to test your limits safely.')

  if (day.scheduledDay.id === 'D' && jointPainFlagged) {
    lines.push('Gentler, low-impact cardio today, based on your check-in.')
  }
  if (day.isToday && lowEnergyFlagged) {
    lines.push('Your energy has been low this week — it is okay to scale today back.')
  }

  return lines.length > 0 ? lines.join(' ') : null
}

export function WeekView() {
  const { profile } = useProfile()
  const { settings } = useSettings()
  const targets = useTargets()
  const { cycleLog, periodDays } = useCycle()
  const { logs } = useWorkoutLog()
  const { streak, downshiftRecommended } = useMotivationState()
  const { jointPainFlagged, lowEnergyFlagged } = useWellbeingState()

  const today = todayLocalDate()
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today))
  const [previewDay, setPreviewDay] = useState<WeekDayInfo | null>(null)
  const pushupLevel = settings.pushupLevel ?? 'pushup-wall'

  const workoutLogsByDate = useMemo(() => {
    const map = new Map<string, 'full' | 'minimal' | 'skipped'>()
    for (const log of logs) map.set(log.date, log.completed)
    return map
  }, [logs])

  const lastPeriodStartDate = cycleLog?.periodStartDates[cycleLog.periodStartDates.length - 1]

  const days = useMemo(
    () =>
      buildWeekDays({
        weekStart,
        today,
        lastPeriodStartDate,
        periodDays,
        avgCycleLength: cycleLog?.avgCycleLength,
        avgPeriodLength: cycleLog?.avgPeriodLength,
        workoutLogsByDate,
      }),
    [weekStart, today, lastPeriodStartDate, periodDays, cycleLog?.avgCycleLength, cycleLog?.avgPeriodLength, workoutLogsByDate]
  )

  const isCurrentWeek = weekStart === startOfWeek(today)
  const checkpointWeightKg = profile?.checkpointWeightKg ?? profile?.goalWeightKg
  const checkpointDate = profile?.checkpointDate ?? profile?.goalDate

  return (
    <div className="space-y-4">
      <header className="px-1">
        {/* This screen is a drill-down from the Dashboard, not a bottom-nav tab —
            it needs its own explicit way back rather than relying on the user to
            find the right nav icon. */}
        <Link
          to="/"
          className="-ml-2 mb-2 inline-flex min-h-[44px] items-center gap-1 rounded-full px-2 text-label font-bold text-ink-500 transition-colors duration-200 active:text-ink-900"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Today
        </Link>
        <p className="text-label font-medium text-ink-500">
          {isCurrentWeek ? 'This week' : 'Browsing another week'}
        </p>
        <h1 className="font-display text-3xl font-extrabold leading-tight">Your week</h1>
      </header>

      {downshiftRecommended && (
        <Card tone="coral">
          <p className="font-body text-[15px] font-medium leading-snug">
            <strong className="font-bold">Rebuilding momentum.</strong> This week is scaled back — no penalty for a rough week. Start with whatever feels doable.
          </p>
        </Card>
      )}

      {/* This-week summary: streak + current adaptive nutrition targets. */}
      <Card tone="forest">
        <h2 className="font-display text-lg font-bold">Where your plan stands</h2>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Flame size={20} aria-hidden="true" />
            <span className="numerals font-display text-xl font-extrabold">{streak}</span>
            <span className={`text-label font-medium ${TONE_MUTED.forest}`}>day streak</span>
          </div>
          <div className="flex items-center gap-2">
            <Utensils size={20} aria-hidden="true" />
            <span className="numerals font-display text-xl font-extrabold">
              {targets.calorieTarget}
            </span>
            <span className={`text-label font-medium ${TONE_MUTED.forest}`}>
              kcal / {targets.proteinTarget}g protein
            </span>
          </div>
        </div>
        <p className={`mt-2 text-label ${TONE_MUTED.forest}`}>
          Targets follow your 7-day average weight, so they adjust as you weigh in.
        </p>
      </Card>

      {/* Goal anchor — deliberately a different, stable-feeling tone from the block
          above: the destination doesn't move week to week, only the execution does. */}
      {profile && (
        <Card tone="ink">
          <p className="flex items-start gap-2 font-display text-xl font-extrabold leading-snug">
            <Anchor size={20} aria-hidden="true" className="mt-1 shrink-0" />
            <span>Still aiming for {checkpointWeightKg} kg by {checkpointDate ? formatDate(checkpointDate) : ''}</span>
          </p>
          <p className={`mt-1 text-label ${TONE_MUTED.ink}`}>
            This only changes if you edit your profile on the You tab — the plan flexes week to
            week, but the destination stays put.
          </p>
        </Card>
      )}

      {/* Week navigation */}
      <div className="flex items-center justify-between gap-2 px-1">
        <button
          type="button"
          aria-label="Previous week"
          onClick={() => setWeekStart((w) => addWeeks(w, -1))}
          className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-white active:scale-[0.97]"
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <p className="font-display text-lg font-bold">{formatWeekRange(weekStart)}</p>
        <button
          type="button"
          aria-label="Next week"
          onClick={() => setWeekStart((w) => addWeeks(w, 1))}
          className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-white active:scale-[0.97]"
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-3">
        {days.map((day) => {
          const guidance = guidanceLine(
            day,
            jointPainFlagged,
            lowEnergyFlagged,
            lastPeriodStartDate ? { lastPeriodStartDate, cycleLength: cycleLog?.avgCycleLength ?? 28 } : undefined
          )
          const tone = day.isToday ? 'sun' : 'white'
          const content = (
            <Card tone={tone}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className={`text-label font-medium ${TONE_MUTED[tone]}`}>
                    {formatDate(day.date, { weekday: true })}
                    {day.isToday ? ' · Today' : ''}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold leading-snug">
                    {day.scheduledDay.title}
                  </h3>
                  <p className={`text-label ${TONE_MUTED[tone]}`}>
                    {day.scheduledDay.durationMinutes === '-'
                      ? 'Recovery & reflection'
                      : `${day.scheduledDay.durationMinutes} min`}
                  </p>
                </div>
                {day.isPast && (
                  <span aria-hidden="true" className="mt-1">
                    {day.loggedCompletion ? (
                      <Check size={18} className="text-ink-900" />
                    ) : (
                      <Circle size={10} className="text-ink-900/30" />
                    )}
                  </span>
                )}
                <span className="sr-only">
                  {day.isPast ? (day.loggedCompletion ? 'Logged' : 'Not logged') : ''}
                </span>
              </div>

              {day.projectedPhase && (
                <Pill className="mt-2 bg-ink-900/10">{PHASE_LABEL[day.projectedPhase]}</Pill>
              )}

              {guidance && (
                <p className={`mt-2 text-label leading-snug ${TONE_MUTED[tone]}`}>{guidance}</p>
              )}
            </Card>
          )

          if (day.isToday) {
            return (
              <Link key={day.date} to="/workout" aria-label={`${day.scheduledDay.title}, today's workout`}>
                {content}
              </Link>
            )
          }

          // Non-today days aren't clickable through to the live player (that only
          // makes sense for today's actual session) — instead, let the user preview
          // exactly what the day involves before it arrives.
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setPreviewDay(day)}
              aria-label={`Preview ${day.scheduledDay.title}, ${formatDate(day.date, { weekday: true })}`}
              className="block w-full text-left"
            >
              {content}
            </button>
          )
        })}
      </div>

      <Modal
        open={previewDay != null}
        onClose={() => setPreviewDay(null)}
        title={previewDay?.scheduledDay.title}
      >
        {previewDay && (
          <div className="space-y-3">
            <p className="text-label text-ink-500">
              {formatDate(previewDay.date, { weekday: true })} ·{' '}
              {previewDay.scheduledDay.durationMinutes === '-'
                ? 'Recovery & reflection'
                : `${previewDay.scheduledDay.durationMinutes} min`}
            </p>

            {previewDay.projectedPhase && (
              <Pill className="bg-ink-900/10">{PHASE_LABEL[previewDay.projectedPhase]}</Pill>
            )}

            {previewDay.scheduledDay.exercises.length > 0 ? (
              <ul className="space-y-2">
                {previewDay.scheduledDay.exercises.map((progExercise, i) => {
                  const resolvedId = resolveExerciseId(
                    progExercise.exerciseId,
                    pushupLevel,
                    jointPainFlagged
                  )
                  const exercise = getExercise(resolvedId)
                  return (
                    <li key={i} className="rounded-chip border-2 border-cream-edge bg-white p-3">
                      <p className="font-display font-bold leading-snug">{exercise.name}</p>
                      <p className="numerals text-label text-ink-500">
                        {progExercise.sets} × {progExercise.reps}
                      </p>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-label text-ink-500">
                A rest day — no session planned, just your weekly check-in.
              </p>
            )}

            {previewDay.scheduledDay.cooldown.length > 0 && (
              <div>
                <p className="text-label font-bold text-ink-500">Cooldown</p>
                <p className="text-label text-ink-500">
                  {previewDay.scheduledDay.cooldown.join(' · ')}
                </p>
              </div>
            )}

            {previewDay.isToday && (
              <Link to="/workout" onClick={() => setPreviewDay(null)}>
                <Button className="w-full">Start today's session</Button>
              </Link>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
