import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Flame, Play, Zap } from 'lucide-react'
import { db } from '../db'
import { getScheduledDay } from '../data/workoutProgram'
import { useCycle } from '../hooks/useCycle'
import { useProfile } from '../hooks/useProfile'
import { useMotivationState } from '../features/dashboard/useMotivationState'
import { todayLocalDate } from '../lib/localDate'

const SEEN_KEY = 'bloom-welcome-seen'
const LOADING = Symbol('loading')

const PHASE_LINE = {
  menstrual: 'Period day: reps are eased about 30%, and a 10-minute mini fully counts.',
  follicular: 'Follicular phase: energy is climbing. Good day to add a rep.',
  ovulation: 'Ovulation: peak strength today. Go get it.',
  luteal: 'Luteal phase: same plan, no pressure to set records.',
} as const

const PHASE_NAME = { menstrual: 'Period', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal' } as const

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/**
 * Once a day, on the first open before she has trained, the app opens on her
 * plan instead of a dashboard: what today is, why it matters (her own words), and
 * one button to start. Dismissed for the rest of the day by any choice.
 */
export function WelcomeSplash() {
  const today = todayLocalDate()
  const navigate = useNavigate()
  const { profile } = useProfile()
  const { phase, cycleDay } = useCycle()
  const { streak } = useMotivationState()
  const todaysLog = useLiveQuery(() => db.workoutLogs.where('date').equals(today).first(), [today], LOADING)
  const [seen, setSeen] = useState(() => {
    try {
      return localStorage.getItem(SEEN_KEY) === today
    } catch {
      return true
    }
  })
  const [leaving, setLeaving] = useState(false)
  const startRef = useRef<HTMLDivElement>(null)

  const show = !seen && todaysLog !== LOADING && !todaysLog && profile != null

  useEffect(() => {
    if (show) startRef.current?.focus()
  }, [show])

  if (!show) return null

  const now = new Date()
  const day = getScheduledDay(now.getDay())
  const isRest = day.id === 'rest'

  function leave(to?: string) {
    try {
      localStorage.setItem(SEEN_KEY, today)
    } catch {
      // Private mode: it just shows again next open.
    }
    setLeaving(true)
    setTimeout(() => {
      setSeen(true)
      if (to) navigate(to)
    }, 200)
  }

  return createPortal(
    <div
      ref={startRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Today's plan"
      className={`outline-none ${leaving ? 'takeover-out' : 'iris-open'} fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-forest px-6 text-white`}
      style={{ paddingTop: 'max(env(safe-area-inset-top), 2rem)', paddingBottom: 'max(env(safe-area-inset-bottom), 1.5rem)' }}
    >
      <div className="flex flex-1 flex-col justify-center">
        <svg viewBox="0 0 100 100" width="72" height="72" aria-hidden="true" className="mb-6">
          {['#FF7BA9', '#FFC53D', '#86DCB6', '#7CC6FF', '#A292FF'].map((fill, i) => (
            <ellipse
              key={fill}
              className="petal"
              cx="50"
              cy="27"
              rx="13"
              ry="22"
              fill={fill}
              style={{ ['--r' as string]: `${i * 72}deg`, animationDelay: `${240 + i * 70}ms` }}
            />
          ))}
          <circle className="bud" cx="50" cy="50" r="11" fill="#FFF6EC" style={{ animationDelay: '620ms' }} />
        </svg>

        <div className="stagger">
          <p className="text-[17px] font-bold text-white/80">
            {greeting(now.getHours())}.{phase && cycleDay ? ` ${PHASE_NAME[phase]}, day ${cycleDay}.` : ''}
          </p>
          <h1 className="mt-2 font-display text-[44px] font-extrabold leading-[1.02] tracking-tight">
            {isRest ? 'Rest day. You earned it.' : day.title}
          </h1>
          <p className="numerals mt-3 text-[17px] font-medium text-white/85">
            {isRest
              ? 'Weigh in, take stock, and do the weekly check-in.'
              : `${day.durationMinutes} min · ${day.exercises.length} ${day.exercises.length === 1 ? 'move' : 'moves'}${phase ? `. ${PHASE_LINE[phase]}` : ''}`}
          </p>
          {profile?.motivationReason && (
            <blockquote className="mt-6 rounded-block bg-white/10 p-4 font-display text-lg font-bold leading-snug">
              &ldquo;{profile.motivationReason}&rdquo;
            </blockquote>
          )}
          <p className="mt-4 flex items-center gap-2 text-[15px] font-bold text-sun">
            <Flame size={18} aria-hidden="true" />
            {streak > 0 ? `${streak}-day streak. Keep it alive.` : 'Day one starts with one set.'}
          </p>
        </div>
      </div>

      <div className="stagger space-y-2 pt-6">
        {isRest ? (
          <button
              type="button"
            onClick={() => leave('/')}
            className="min-h-[60px] w-full rounded-full bg-white font-display text-xl font-extrabold text-ink-900 active:scale-[0.97]"
          >
            Open today
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => leave('/workout?focus=full')}
              className="nudge flex min-h-[60px] w-full items-center justify-center gap-2 rounded-full bg-sun font-display text-xl font-extrabold text-ink-900 active:scale-[0.97]"
            >
              <Play size={22} fill="currentColor" aria-hidden="true" />
              Let&rsquo;s go
            </button>
            {day.exercises.length > 3 && (
              <button
                type="button"
                onClick={() => leave('/workout?focus=mini')}
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-white/15 text-[17px] font-bold text-white active:scale-[0.97]"
              >
                <Zap size={18} aria-hidden="true" />
                Just 10 minutes
              </button>
            )}
          </>
        )}
        <button
          type="button"
          onClick={() => leave()}
          className="min-h-[48px] w-full text-[15px] font-bold text-white/75 underline underline-offset-4"
        >
          Not now
        </button>
      </div>
    </div>,
    document.body
  )
}
