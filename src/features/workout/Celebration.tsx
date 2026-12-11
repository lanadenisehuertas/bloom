import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Flame } from 'lucide-react'
import { useCountUp } from '../../hooks/useCountUp'

const PETAL_COLOURS = ['#FF7BA9', '#FFC53D', '#86DCB6', '#7CC6FF', '#A292FF', '#FF7F4D']

/** Deterministic scatter so renders (and tests) are stable. */
const PETALS = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 37) % 100,
  drift: `${((i * 53) % 60) - 30}px`,
  spin: `${((i * 97) % 540) - 270}deg`,
  dur: `${2.4 + ((i * 7) % 10) / 10}s`,
  delay: `${(i % 6) * 90}ms`,
  colour: PETAL_COLOURS[i % PETAL_COLOURS.length],
}))

/**
 * The payoff. Shown once, right after a session is logged: petals fall, the
 * flower opens, the streak counts up. Doing the workout should feel like
 * something happened.
 */
export function Celebration({
  minimal,
  setsDone,
  minutes,
  streak,
  onDone,
}: {
  minimal: boolean
  setsDone: number
  /** 0 when the session wasn't timed (logged from the list). */
  minutes: number
  streak: number
  onDone: () => void
}) {
  const shownStreak = useCountUp(streak, 900)
  const buttonRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    buttonRef.current?.focus()
    navigator.vibrate?.([40, 40, 80])
  }, [])

  return createPortal(
    <div
      ref={buttonRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Session logged"
      className="takeover-in fixed inset-0 z-[60] outline-none flex flex-col items-center justify-center overflow-hidden bg-forest px-6 text-center text-white"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {PETALS.map((p, i) => (
          <span
            key={i}
            className="petal-fall absolute top-0 block h-4 w-2.5 rounded-full"
            style={{
              left: `${p.left}%`,
              background: p.colour,
              ['--drift' as string]: p.drift,
              ['--spin' as string]: p.spin,
              ['--dur' as string]: p.dur,
              ['--delay' as string]: p.delay,
            }}
          />
        ))}
      </div>

      <div className="stagger relative flex flex-col items-center">
        <svg viewBox="0 0 100 100" width="140" height="140" aria-hidden="true">
          {['#FF7BA9', '#FFC53D', '#86DCB6', '#7CC6FF', '#A292FF'].map((fill, i) => (
            <ellipse
              key={fill}
              className="petal"
              cx="50"
              cy="27"
              rx="13"
              ry="22"
              fill={fill}
              style={{ ['--r' as string]: `${i * 72}deg`, animationDelay: `${300 + i * 80}ms` }}
            />
          ))}
          <circle className="bud" cx="50" cy="50" r="11" fill="#FFF6EC" style={{ animationDelay: '760ms' }} />
        </svg>
        <h2 className="mt-4 font-display text-[40px] font-extrabold leading-none tracking-tight">
          {minimal ? 'You showed up.' : 'Session done.'}
        </h2>
        <p className="mt-3 max-w-xs text-[17px] font-medium leading-snug text-white/90">
          {minimal
            ? 'A short day still counts. That is how habits survive the lazy days.'
            : 'Every set is in the book. Future you is already stronger for it.'}
        </p>
        <dl className={`mt-8 grid gap-3 ${minutes > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <div className="rounded-chip bg-white/10 px-4 py-3">
            <dt className="text-micro font-bold text-white/75">Sets</dt>
            <dd className="numerals font-display text-3xl font-extrabold">{setsDone}</dd>
          </div>
          {/* Minutes only when the session was actually timed (guided). */}
          {minutes > 0 && (
            <div className="rounded-chip bg-white/10 px-4 py-3">
              <dt className="text-micro font-bold text-white/75">Minutes</dt>
              <dd className="numerals font-display text-3xl font-extrabold">{minutes}</dd>
            </div>
          )}
          <div className="rounded-chip bg-sun px-4 py-3 text-ink-900">
            <dt className="flex items-center justify-center gap-1 text-micro font-bold">
              <Flame size={12} aria-hidden="true" /> Streak
            </dt>
            <dd className="numerals font-display text-3xl font-extrabold">{shownStreak}</dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={onDone}
          className="mt-10 min-h-[56px] rounded-full bg-white px-10 font-display text-lg font-extrabold text-ink-900 active:scale-[0.97]"
        >
          Back to today
        </button>
      </div>
    </div>,
    document.body
  )
}
