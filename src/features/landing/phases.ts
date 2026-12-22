import { CyclePhase, detectPhase, isLateLuteal } from '../../domain/cycle'
import { applyCyclePhaseModifier } from '../../domain/workoutProgram'
import { WORKOUT_DAYS } from '../../data/workoutProgram'

/** The sample cycle on this page: Bloom's own starting defaults. */
export const CYCLE_DAYS = 28
export const PERIOD_DAYS = 5

export type StopKey = 'period' | 'follicular' | 'ovulation' | 'early-luteal' | 'late-luteal'

export interface Stop {
  key: StopKey
  phase: CyclePhase
  label: string
  from: number
  to: number
  /** The day a tap on this phase lands on. */
  day: number
  meaning: string
  body: string
  fill: string
  tint: string
}

/** Copy only. Reps and rest always come from the app's own modifier (see dayPlan). */
export const STOPS: Stop[] = [
  {
    key: 'period', phase: 'menstrual', label: 'Period', from: 1, to: 5, day: 3,
    meaning: 'The days you bleed. The app also calls this “menstrual”.',
    body: 'Many people feel crampy or tired. If that is you, do less or swap in a gentle recovery session.',
    fill: '#C42557', tint: '#FFE3EC',
  },
  {
    key: 'follicular', phase: 'follicular', label: 'Follicular', from: 6, to: 13, day: 9,
    meaning: 'The stretch between your period and the release of an egg.',
    body: 'Estrogen rises and your energy may be higher. If today feels easy, add a rep or a little weight.',
    fill: '#86DCB6', tint: '#E3F6EC',
  },
  {
    key: 'ovulation', phase: 'ovulation', label: 'Ovulation', from: 14, to: 14, day: 14,
    meaning: 'Your body releases an egg, often near the middle of your cycle.',
    body: 'If you feel good, see what you can lift today. If you don’t, do your normal plan.',
    fill: '#FFC53D', tint: '#FFF1CC',
  },
  {
    key: 'early-luteal', phase: 'luteal', label: 'Early luteal', from: 15, to: 21, day: 18,
    meaning: 'Luteal means the days after ovulation, up to your next period.',
    body: 'Progesterone rises. Train as normal and keep water close.',
    fill: '#A292FF', tint: '#ECE8FF',
  },
  {
    key: 'late-luteal', phase: 'luteal', label: 'Late luteal', from: 22, to: 28, day: 25,
    meaning: 'The last 7 days before your next period.',
    body: 'Hormones drop and PMS may show up. Bloom trims a few reps and gives you longer rests.',
    fill: '#A292FF', tint: '#ECE8FF',
  },
]

export function stopForDay(day: number): Stop {
  const phase = detectPhase(day, CYCLE_DAYS, PERIOD_DAYS)
  if (phase !== 'luteal') return STOPS.find((s) => s.phase === phase)!
  return STOPS.find((s) => s.key === (isLateLuteal(day, CYCLE_DAYS) ? 'late-luteal' : 'early-luteal'))!
}

/** What Bloom really does on a cycle day, read from the code the app runs. */
export function dayPlan(day: number) {
  const stop = stopForDay(day)
  const mod = applyCyclePhaseModifier(WORKOUT_DAYS.A, stop.phase, { cycleDay: day, cycleLength: CYCLE_DAYS })
  const change = mod.repReductionPct
    ? `About ${mod.repReductionPct}% fewer reps`
    : mod.nudgeProgressiveOverload
      ? 'Add a rep or a little weight'
      : mod.testDay
        ? 'Try your strength'
        : 'Your normal plan'
  return {
    stop,
    change,
    repShare: 100 - mod.repReductionPct,
    restSeconds: mod.restSeconds,
    note: mod.lowerBarMessage,
  }
}

/** Where each phase starts, in days, plus the end of the cycle. */
const KNOTS = [...STOPS.map((s) => s.from - 1), CYCLE_DAYS]
/** Speed at each start: the harmonic mean of the phases either side. */
const SPEEDS = KNOTS.map((_, i) => {
  const before = KNOTS[i] - KNOTS[i - 1]
  const after = KNOTS[i + 1] - KNOTS[i]
  if (i === 0) return after
  if (i === STOPS.length) return before
  return (2 * before * after) / (before + after)
})

/** Scroll progress (0 to 1) and position in the cycle (0 to 28 days, fractions
 *  included), both ways. Each phase gets an equal share of the scroll, so one-day
 *  ovulation is as easy to land on as the rest. The curve is smooth (a monotone
 *  cubic), so the wheel eases into a short phase instead of changing speed at once. */
export function posAtProgress(p: number): number {
  const at = Math.min(Math.max(p, 0), 0.9999)
  const x = at * STOPS.length
  const i = Math.floor(x)
  const t = x - i
  const a = (1 + 2 * t) * (1 - t) ** 2 * KNOTS[i] + t ** 2 * (3 - 2 * t) * KNOTS[i + 1]
  const byPhase = a + t * (1 - t) ** 2 * SPEEDS[i] - t ** 2 * (1 - t) * SPEEDS[i + 1]
  // Part equal time per phase, so one-day ovulation is not skipped, and part
  // constant speed, so the wheel never seems to brake.
  return 0.6 * byPhase + 0.4 * at * CYCLE_DAYS
}

export function progressAtPos(pos: number): number {
  let lo = 0
  let hi = 1
  for (let n = 0; n < 24; n++) {
    const mid = (lo + hi) / 2
    if (posAtProgress(mid) < pos) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

export const dayAtPos = (pos: number) => Math.min(CYCLE_DAYS, Math.floor(pos) + 1)
export const dayAtProgress = (p: number) => dayAtPos(posAtProgress(p))
export const progressAtDay = (day: number) => progressAtPos(day - 0.5)
