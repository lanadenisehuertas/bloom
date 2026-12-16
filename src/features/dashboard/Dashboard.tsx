import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { TONE_MUTED } from '../../components/tones'
import { Pill } from '../../components/Pill'
import { Modal } from '../../components/Modal'
import { Flame, ArrowUpRight, Plus, ArrowRight, CheckCircle2, Play, Zap } from 'lucide-react'
import { useProfile } from '../../hooks/useProfile'
import { useTodayLog } from '../../hooks/useTodayLog'
import { useCycle } from '../../hooks/useCycle'
import { useWorkoutLog } from '../../hooks/useWorkoutLog'
import { getScheduledDay } from '../../data/workoutProgram'
import { applyCyclePhaseModifier } from '../../domain/workoutProgram'
import { WeeklyCheckin } from '../checkin/WeeklyCheckin'
import { useMotivationState } from './useMotivationState'
import { WeekStrip } from './WeekStrip'
import { useToast } from '../../components/Toast'
import { CycleRing } from '../../components/CycleRing'
import { useCountUp } from '../../hooks/useCountUp'
import { Posy } from '../../components/Posy'
import { posyReact } from '../../components/posyEvents'
import { mascotLine, mascotMood } from '../../domain/mascot'

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** Eight cups is a common everyday target; the tile fills toward it. */
const WATER_GOAL = 8

/** What today's phase does to the plan, in one line. */
const PHASE_EFFECT = {
  menstrual: 'Reps eased ~30%; a 10-min mini fully counts',
  follicular: 'Good window to add a rep',
  ovulation: 'Peak strength day',
  luteal: 'Same volume, no PR chasing',
} as const

const PHASE_NAME = { menstrual: 'Period', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal' } as const

export function Dashboard() {
  const { profile } = useProfile()
  const { log, updateToday, date: todayIso } = useTodayLog()
  const { phase, cycleDay, cycleContext, forecast, avgCycleLength, avgPeriodLength } = useCycle()
  const { logs: workoutLogs } = useWorkoutLog()
  const { streak, downshiftRecommended } = useMotivationState()
  const [showCheckin, setShowCheckin] = useState(false)
  const toast = useToast()

  const today = new Date()
  const isRestDay = today.getDay() === 0
  const todaysDay = getScheduledDay(today.getDay())
  const modifier = phase ? applyCyclePhaseModifier(todaysDay, phase, cycleContext) : null
  const water = log?.waterCount ?? 0
  const shownWater = useCountUp(water, 350)
  const todaysWorkoutLog = workoutLogs.find((l) => l.date === todayIso)
  const completed = todaysWorkoutLog?.completed
  const mascot = {
    completedToday: completed === 'full' || completed === 'minimal' ? completed : null,
    isRestDay,
    phase: phase ?? null,
    hour: today.getHours(),
  }

  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between gap-3 px-1">
        <div>
          <p className="text-label font-medium text-ink-500">
            {WEEKDAY[today.getDay()]}
            {phase && cycleDay ? ` · ${PHASE_NAME[phase]}, day ${cycleDay}` : ''}
          </p>
          <h1 className="font-display text-3xl font-extrabold leading-tight">Today</h1>
        </div>
        {/* A "0-day streak" greets a new user with a zero; show it once it's earned. */}
        {streak > 0 && (
          <Pill className="mb-1.5 shrink-0 bg-sun text-ink-900">
            <Flame size={13} aria-hidden="true" />
            {streak}-day streak
          </Pill>
        )}
      </header>

      <WeekStrip logs={workoutLogs} />

      {downshiftRecommended && (
        <Card tone="coral">
          <p className="font-body text-[15px] font-medium leading-snug">
            <strong className="font-bold">Rebuilding momentum.</strong> Let's pick back up today — no penalty for a rough week. Start with whatever feels doable.
          </p>
        </Card>
      )}

      {/* Posy stands on the edge of the hero card and speaks for today's plan. The
          negative margin cancels the stack gap so her feet touch the card. */}
      <div className="relative z-10 !-mb-[22px] flex items-end justify-end gap-1 pr-2">
        <p className="mb-9 rounded-chip rounded-br-[4px] bg-white px-4 py-2.5 font-display text-[15px] font-bold leading-snug">
          {mascotLine(mascot)}
        </p>
        <Posy mood={mascotMood(mascot)} size={148} greet="wave" tappable className="-mr-3 -mt-3 shrink-0" />
      </div>

      {/* Hero: the one thing that matters today */}
      <Card tone="forest" className="relative overflow-hidden">
        {/* Status only — shown once there IS a status to report. */}
        {todaysWorkoutLog && (
          <Pill className="mb-3 bg-mint text-ink-900">
            <CheckCircle2 size={13} aria-hidden="true" />
            {todaysWorkoutLog.completed === 'full' ? 'Done for today' : 'Mini day logged'}
          </Pill>
        )}
        <h2 className="font-display text-[40px] font-extrabold leading-none tracking-tight">
          {todaysDay.title}
        </h2>
        <p className={`numerals mt-2 text-[15px] font-medium ${TONE_MUTED.forest}`}>
          {isRestDay
            ? 'Rest day · recovery & reflection'
            : todaysWorkoutLog?.completed === 'full'
              ? 'Done. Drink some water and get your protein in.'
              : `Today's plan · ${todaysDay.durationMinutes} min · ${todaysDay.exercises.length} ${todaysDay.exercises.length === 1 ? 'move' : 'moves'}`}
        </p>

        {modifier?.lowerBarMessage && (
          <p className="mt-3 rounded-chip bg-white/15 p-3 text-label font-medium leading-snug">
            {modifier.lowerBarMessage}
          </p>
        )}

        {/* Links, not buttons: each goes somewhere. "Start" drops straight into the
            guided session, so there is nothing between her and the first set. */}
        {isRestDay ? (
          <button
            type="button"
            onClick={() => setShowCheckin(true)}
            className="mt-5 inline-flex min-h-[52px] items-center justify-center rounded-full bg-white px-6 font-body text-[15px] font-bold text-ink-900 transition-transform duration-200 active:scale-[0.97]"
          >
            Do the weekly check-in
          </button>
        ) : todaysWorkoutLog?.completed === 'full' ? (
          <Link
            to="/workout"
            className="mt-5 inline-flex min-h-[52px] items-center justify-center rounded-full bg-white px-6 font-body text-[15px] font-bold text-ink-900 transition-transform duration-200 active:scale-[0.97]"
          >
            View workout
          </Link>
        ) : (
          <div className="mt-5 flex gap-2">
            <Link
              to="/workout?focus=full"
              className="nudge inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-sun px-5 font-display text-lg font-extrabold text-ink-900 transition-transform duration-200 active:scale-[0.97]"
            >
              <Play size={18} fill="currentColor" aria-hidden="true" />
              {todaysWorkoutLog ? 'Finish full session' : 'Start workout'}
            </Link>
            {!todaysWorkoutLog && todaysDay.exercises.length > 3 && (
              <Link
                to="/workout?focus=mini"
                className="inline-flex min-h-[56px] items-center justify-center gap-1.5 rounded-full bg-white/15 px-4 text-[15px] font-bold text-white transition-transform duration-200 active:scale-[0.97]"
              >
                <Zap size={16} aria-hidden="true" />
                10 min
              </Link>
            )}
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-x-5">
          {!isRestDay && todaysWorkoutLog?.completed !== 'full' && (
            <Link to="/workout" className="inline-flex min-h-[44px] items-center text-label font-bold text-white/90 underline underline-offset-4">
              See the full plan
            </Link>
          )}
          <Link to="/exercises" className="inline-flex min-h-[44px] items-center gap-1 text-label font-bold text-white/90 underline underline-offset-4">
            Exercise library
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </Card>

      {/* Cycle: the reason the plan changes day to day, made visible. */}
      <Link
        to="/cycle"
        className="flex items-center gap-4 rounded-block border-2 border-cream-edge bg-white p-4 text-ink-900 transition-transform duration-200 active:scale-[0.98]"
      >
        {phase && cycleDay ? (
          <>
            <CycleRing cycleDay={cycleDay} cycleLength={avgCycleLength} periodLength={avgPeriodLength} size={64} />
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-extrabold leading-tight">{PHASE_NAME[phase]} phase</span>
              <span className="mt-0.5 block text-label font-medium text-ink-500">
                {PHASE_EFFECT[phase]}
                {phase !== 'menstrual' && forecast && forecast.daysUntilNextPeriod > 0
                  ? ` · period in ~${forecast.daysUntilNextPeriod}d`
                  : ''}
              </span>
            </span>
          </>
        ) : (
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-extrabold leading-tight">Sync workouts to your cycle</span>
            <span className="mt-0.5 block text-label font-medium text-ink-500">
              Mark your last period and intensity adapts by phase.
            </span>
          </span>
        )}
        <ArrowRight size={20} aria-hidden="true" className="shrink-0" />
      </Link>

      {/* Why — her own words, kept close to the action it motivates */}
      <Card tone="blush">
        <p className="text-label font-bold">Why you're here</p>
        <p className="mt-1 font-display text-xl font-extrabold leading-snug">
          {profile?.motivationReason || 'Building your hourglass shape, one session at a time.'}
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card tone="sky" className="flex min-h-[156px] flex-col">
          {/* Water level rises toward the goal — the tile itself is the gauge. */}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-full origin-bottom bg-white/35 transition-transform duration-500 [transition-timing-function:var(--ease-out)]"
            style={{ transform: `scaleY(${Math.min(water / WATER_GOAL, 1)})` }}
          />
          <span className="relative numerals font-display text-numeral font-extrabold">{shownWater}</span>
          <span className={`relative mt-1 text-label font-medium ${TONE_MUTED.sky}`}>
            {water >= WATER_GOAL ? `cups — goal of ${WATER_GOAL} met` : `of ${WATER_GOAL} cups of water`}
          </span>
          <button
            type="button"
            onClick={() => {
              void updateToday({ waterCount: water + 1 })
              posyReact('sip')
              toast({
                message: `${water + 1} ${water + 1 === 1 ? 'cup' : 'cups'} of water today`,
                undo: () => updateToday({ waterCount: water }),
              })
            }}
            aria-label="Add a cup of water"
            className="relative mt-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink-900 text-white transition-transform duration-200 active:scale-[0.94]"
          >
            <Plus size={22} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </Card>
        <button
          type="button"
          onClick={() => setShowCheckin(true)}
          className="flex min-h-[156px] flex-col rounded-block bg-sun p-5 text-left text-ink-900 transition-transform duration-200 active:scale-[0.98]"
        >
          <span className="font-display text-xl font-extrabold leading-tight">Weekly check-in</span>
          <span className={`mt-1 text-label font-medium ${TONE_MUTED.sun}`}>How the week felt</span>
          <span
            aria-hidden="true"
            className="mt-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink-900 text-white"
          >
            <ArrowRight size={22} strokeWidth={2.5} />
          </span>
        </button>
      </div>

      <Modal open={showCheckin} onClose={() => setShowCheckin(false)} title="Weekly reflection">
        <WeeklyCheckin
          onDone={() => {
            setShowCheckin(false)
            toast({ message: 'Check-in saved. Next week adapts to it.' })
          }}
        />
      </Modal>
    </div>
  )
}
