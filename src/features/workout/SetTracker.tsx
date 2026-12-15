import { useEffect, useState } from 'react'
import { Check, TimerReset, X } from 'lucide-react'

/**
 * Sets ticked off during today's session. Kept in localStorage, not the database:
 * it is scratch state for the session in progress, but it must survive the phone
 * locking or the tab reloading mid-workout.
 */
export function useSetProgress(storageKey: string) {
  const [done, setDone] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Record<string, number>
    } catch {
      return {}
    }
  })
  // Yesterday's ticks are meaningless today; drop them so storage doesn't grow.
  useEffect(() => {
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i)
        if (key?.startsWith('bloom-sets-') && key !== storageKey && !key.startsWith(storageKey.slice(0, 21))) {
          localStorage.removeItem(key)
        }
      }
    } catch {
      // Storage unavailable: nothing to clean.
    }
  }, [storageKey])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(done))
    } catch {
      // Private mode or full storage: progress just won't survive a reload.
    }
  }, [storageKey, done])
  return [done, setDone] as const
}

/** One chip per set. Tapping the next set ticks it; tapping the last ticked set
 *  un-ticks it, so a mis-tap is one tap to fix. */
export function SetChips({
  exerciseName,
  sets,
  done,
  onChange,
}: {
  exerciseName: string
  sets: number
  done: number
  onChange: (next: number, ticked: boolean) => void
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={`${exerciseName} sets`}>
      {Array.from({ length: sets }, (_, i) => {
        const n = i + 1
        const isDone = n <= done
        return (
          <button
            key={`${n}-${isDone}`}
            type="button"
            aria-pressed={isDone}
            aria-label={`Set ${n} of ${sets}${isDone ? ', done' : ''}`}
            onClick={() => (n === done ? onChange(n - 1, false) : onChange(n, n > done))}
            className={`flex h-11 min-w-[52px] items-center justify-center gap-1 rounded-full px-4 text-[15px] font-bold transition-colors duration-200 ${
              isDone ? 'pop bg-forest text-white' : 'bg-cream-deep text-ink-900 active:bg-cream-edge'
            }`}
          >
            {isDone ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : null}
            {n}
          </button>
        )
      })}
    </div>
  )
}

/** Counts down between sets. The length comes from her cycle phase (longer on
 *  period days and in the pre-period week). Buzzes when it runs out. */
export function RestTimer({ endsAt, total, onEnd }: { endsAt: number; total: number; onEnd: () => void }) {
  const [now, setNow] = useState(() => Date.now())
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000))

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (remaining > 0) return
    navigator.vibrate?.([120, 60, 120])
    onEnd()
  }, [remaining, onEnd])

  return (
    <div className="flex items-center gap-3 rounded-chip bg-ink-900 px-4 py-2 text-white" role="timer" aria-live="off">
      <TimerReset size={18} aria-hidden="true" className="shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-label font-bold">
          Rest <span className="numerals">{remaining}s</span>
        </p>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/20">
          <div className="drain h-full rounded-full bg-sun" style={{ transform: `scaleX(${remaining / total})` }} />
        </div>
      </div>
      <button
        type="button"
        onClick={onEnd}
        aria-label="Skip rest"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 active:bg-white/25"
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  )
}

/** Five petals open when a session is logged: the one celebratory moment in the app. */
export function BloomBurst() {
  const petals = ['#FF7BA9', '#FFC53D', '#86DCB6', '#7CC6FF', '#A292FF']
  return (
    <svg viewBox="0 0 100 100" width="56" height="56" aria-hidden="true" className="shrink-0">
      {petals.map((fill, i) => (
        <ellipse
          key={fill}
          className="petal"
          cx="50"
          cy="27"
          rx="13"
          ry="22"
          fill={fill}
          style={{ ['--r' as string]: `${i * 72}deg`, animationDelay: `${i * 70}ms` }}
        />
      ))}
      <circle className="bud" cx="50" cy="50" r="11" fill="#17171F" />
    </svg>
  )
}
