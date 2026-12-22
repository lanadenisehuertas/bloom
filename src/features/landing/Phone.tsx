import { ReactNode, memo } from 'react'
import { Apple, ArrowRight, CalendarHeart, Dumbbell, Home, LineChart, Play, UserRound, Zap } from 'lucide-react'
import { Card } from '../../components/Card'
import { CycleRing } from '../../components/CycleRing'
import { WORKOUT_DAYS } from '../../data/workoutProgram'
import { CYCLE_DAYS, PERIOD_DAYS, STOPS, dayPlan } from './phases'
import { Stack } from './Stack'

const DEPTH = Array.from({ length: 12 }, (_, i) => -2 * (12 - i))

/** Always one size: a full phone keeps a 390 x 844 screen whatever is inside it.
 *  Flat device drawn in CSS so the screen inside stays live. It matches the 3D
 *  renders (phone-hero, phone-bad): rose metal rim, black bezel, camera pill, keys.
 *  `crop` cuts the bottom off for phones that rise out of a tile. */
export function Phone({ children, className = '', crop = false, tilt }: { children: ReactNode; className?: string; crop?: boolean; tilt?: number }) {
  return (
    <div data-tilt={tilt} className={`device tilt ${crop ? 'device-crop' : ''} ${className}`}>
      {/* Slices of the body behind the front, so the phone has real thickness when it turns. */}
      {DEPTH.map((z) => (
        <span key={z} aria-hidden="true" className="device-slice" style={{ transform: `translateZ(${z}px)` }} />
      ))}
      <span aria-hidden="true" className="device-key left-[-3px] top-[92px] h-[22px]" />
      <span aria-hidden="true" className="device-key left-[-3px] top-[134px] h-[44px]" />
      <span aria-hidden="true" className="device-key left-[-3px] top-[188px] h-[44px]" />
      <span aria-hidden="true" className="device-key right-[-3px] top-[148px] h-[68px]" />
      <div className="device-bezel">
        <div className="device-screen">
          <div aria-hidden="true" className="device-status">
            <span>9:41</span>
            <span className="device-pill" />
            <svg width="62" height="13" viewBox="0 0 76 16" fill="currentColor">
              <path d="M0 11a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4H0zM6 8a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v7H6zM12 5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v10h-4zM18 2a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v13h-4z" />
              <path d="M28 5.5a12 12 0 0 1 16 0l-2 2.3a9 9 0 0 0-12 0zM31.500 9.500a6.800 6.800 0 0 1 9 0L36 15z" />
              <rect x="50.5" y="2" width="21" height="12" rx="3.5" fill="none" stroke="currentColor" />
              <rect x="52.5" y="4" width="17" height="8" rx="2" />
              <rect x="73" y="6" width="2" height="4" rx="1" />
            </svg>
          </div>
          <div className="device-app">{children}</div>
        </div>
      </div>
    </div>
  )
}

/** A screenshot of the running app, taken with made-up sample data. */
export function Screen({ name, alt, eager = false }: { name: string; alt: string; eager?: boolean }) {
  return (
    <img
      src={`/landing/${name}.webp`}
      alt={alt}
      width={780}
      height={1584}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className="block h-auto w-full"
    />
  )
}

/** Where the app's Today has no note, the same advice from its Workout and Cycle screens. */
const PHONE_NOTES = STOPS.map((s): [string, ReactNode] => {
  const text =
    dayPlan(s.day).note ??
    (s.phase === 'ovulation'
      ? 'A good day to test a max clean rep, with extra care on landings.'
      : 'Consider adding a rep or a little resistance if today’s sets feel easy.')
  return [s.key, <p key={s.key}>{text}</p>]
})

const NAV = [
  ['Today', Home], ['Workout', Dumbbell], ['Food', Apple], ['Cycle', CalendarHeart], ['Progress', LineChart], ['You', UserRound],
] as const

const PHASE_NAME = { menstrual: 'Period', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal' } as const

/** The app's Today screen for any cycle day, built from the same Card, CycleRing
 *  and phase rules the app uses. Decorative here: the text beside it says the same. */
export const TodayPhone = memo(function TodayPhone({ day, className = '' }: { day: number; className?: string }) {
  const { stop, restSeconds } = dayPlan(day)
  const workout = WORKOUT_DAYS.A
  return (
    <div aria-hidden="true" className={className}>
      <Phone>
        <div className="flex h-full flex-col">
        <div className="min-h-0 flex-1 space-y-3 overflow-hidden px-2.5 pt-2">
          <div className="px-1">
            <p className="text-label font-medium text-ink-500">Monday · {PHASE_NAME[stop.phase]}, day {day}</p>
            <p className="font-display text-[26px] font-extrabold leading-tight">Today</p>
          </div>
          <Card tone="forest" className="!px-4">
            <p className="font-display text-[32px] font-extrabold leading-none tracking-tight">{workout.title}</p>
            <p className="numerals mt-2 text-label font-medium text-white/90">
              {workout.durationMinutes} min · {workout.exercises.length} moves · {restSeconds}s rest
            </p>
            <Stack active={stop.key} items={PHONE_NOTES} className="mt-3 items-center rounded-chip bg-white/15 p-2.5 text-[13px] font-medium leading-snug" />
            <div className="mt-4 flex gap-2">
              <span className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-sun font-display text-[15px] font-extrabold text-ink-900">
                <Play size={14} fill="currentColor" />
                Start workout
              </span>
              <span className="inline-flex min-h-[48px] items-center gap-1 whitespace-nowrap rounded-full bg-white/15 px-2 text-label font-bold">
                <Zap size={14} />
                10 min
              </span>
            </div>
          </Card>
          <div className="flex items-center gap-2.5 rounded-block border-2 border-cream-edge bg-white p-3.5">
            <CycleRing cycleDay={day} cycleLength={CYCLE_DAYS} periodLength={PERIOD_DAYS} size={58} />
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[17px] font-extrabold leading-tight">{PHASE_NAME[stop.phase]} phase</span>
              <span className="mt-0.5 block text-label font-medium text-ink-500">
                {stop.phase === 'menstrual' ? 'Reps eased ~30%' : `Period in ~${CYCLE_DAYS + 1 - day}d`}
              </span>
            </span>
            <ArrowRight size={18} />
          </div>
        </div>
        <div className="device-nav flex flex-none rounded-t-block bg-ink-900 px-1.5 pb-2.5 pt-2">
          {NAV.map(([label, Icon], i) => (
            <span key={label} className={`flex min-h-[46px] flex-1 flex-col items-center justify-center gap-1 rounded-chip text-[10px] font-bold tracking-tight ${i === 0 ? 'bg-sun text-ink-900' : 'text-white/75'}`}>
              <Icon size={17} strokeWidth={i === 0 ? 2.5 : 2} />
              {label}
            </span>
          ))}
        </div>
        </div>
      </Phone>
    </div>
  )
})
