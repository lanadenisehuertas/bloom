import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Posy } from '../../components/Posy'
import { loadPosy, type PosyMoveName } from '../../components/posyMoves'
import { ArrowLeft, ArrowUpRight, Check, Pause, Play, Plus, SkipForward, X } from 'lucide-react'

export interface FocusItem {
  key: string
  name: string
  /** The exercise Posy acts out next to it. */
  move: PosyMoveName
  muscleLabel: string
  sets: number
  reps: string
  cues: string[]
  videoUrl: string
  accent: string
}

/**
 * Seconds for a timed move ("20-30s", "15 pulses + 20s hold", "10 min flow"), so
 * she can just press start instead of counting. Null for rep-counted moves.
 */
export function timedSeconds(reps: string): number | null {
  const min = /(\d+)(?:-(\d+))?\s*min/.exec(reps)
  if (min) return Number(min[1]) * 60
  const sec = /(\d+)(?:-(\d+))?s\b/.exec(reps)
  if (sec) return Number(sec[2] ?? sec[1])
  return null
}

/** Little push copy keyed to where she is — never guilt, always "nearly there". */
function cheer(done: number, total: number, isLastSetOfMove: boolean, movesLeft: number): string {
  if (done === 0) return 'First set. Just this one.'
  if (done / total >= 0.5 && done / total < 0.6) return 'Halfway. The hard part is behind you.'
  if (isLastSetOfMove && movesLeft === 0) return 'Last set of the whole session.'
  if (isLastSetOfMove) return 'Last set of this move.'
  if (movesLeft === 1) return 'Final move. Finish strong.'
  return 'Keep going, steady pace.'
}

function Ring({ fraction, size, stroke, className = '' }: { fraction: number; size: number; stroke: number; className?: string }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className={className}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(Math.max(fraction, 0), 1))}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 300ms linear' }}
      />
    </svg>
  )
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(id)
  }, [active])
  return now
}

/**
 * The guided session: one move at a time, a big "set done" button, a rest ring
 * between sets, and automatic hand-off to the next move. Built for the days when
 * starting is the hard part: no list to scroll, nothing to decide.
 */
export function FocusSession({
  items,
  setsDone,
  onSetsChange,
  restSeconds,
  mini,
  onFinish,
  onClose,
}: {
  items: FocusItem[]
  setsDone: Record<string, number>
  onSetsChange: (key: string, done: number) => void
  restSeconds: number
  mini: boolean
  onFinish: () => void
  onClose: () => void
}) {
  // Start on the first move that still has sets to do (resuming after a break).
  const firstOpen = items.findIndex((it) => (setsDone[it.key] ?? 0) < it.sets)
  const [index, setIndex] = useState(firstOpen === -1 ? 0 : firstOpen)
  const [direction, setDirection] = useState<'next' | 'prev'>('next')
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null)
  const [timer, setTimer] = useState<{ endsAt: number; total: number; pausedLeft?: number } | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  const item = items[index]
  // She changes pose the instant the move changes, so have the next ones ready.
  useEffect(() => {
    for (const clip of ['rest', 'jump-ready', items[index].move, items[index + 1]?.move ?? items[index].move] as const) void loadPosy(clip)
  }, [items, index])
  const done = Math.min(setsDone[item.key] ?? 0, item.sets)
  const totalSets = items.reduce((s, it) => s + it.sets, 0)
  const doneSets = items.reduce((s, it) => s + Math.min(setsDone[it.key] ?? 0, it.sets), 0)
  const movesLeft = items.length - 1 - index
  const timed = useMemo(() => timedSeconds(item.reps), [item.reps])
  const now = useNow(rest != null || (timer != null && timer.pausedLeft == null))

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const goTo = useCallback(
    (next: number) => {
      setDirection(next > index ? 'next' : 'prev')
      setTimer(null)
      setIndex(next)
    },
    [index]
  )

  const completeSet = useCallback(() => {
    const nextDone = Math.min(done + 1, item.sets)
    onSetsChange(item.key, nextDone)
    setTimer(null)
    navigator.vibrate?.(30)
    const moveFinished = nextDone >= item.sets
    const sessionFinished = moveFinished && index === items.length - 1
    if (sessionFinished) {
      setRest(null)
      onFinish()
      return
    }
    setRest({ endsAt: Date.now() + restSeconds * 1000, total: restSeconds })
    if (moveFinished) goTo(index + 1)
  }, [done, item, index, items.length, onSetsChange, onFinish, restSeconds, goTo])

  // Rest runs out: buzz and drop back into the work view. A timeout (not a
  // per-tick check) so it fires exactly once at the end.
  const restLeft = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0
  useEffect(() => {
    if (!rest) return
    const id = setTimeout(() => {
      navigator.vibrate?.([120, 60, 120])
      setRest(null)
    }, Math.max(0, rest.endsAt - Date.now()))
    return () => clearTimeout(id)
  }, [rest])

  const timerLeft = timer
    ? timer.pausedLeft ?? Math.max(0, Math.ceil((timer.endsAt - now) / 1000))
    : timed ?? 0
  // A timed move ticks its own set off when the clock runs out.
  useEffect(() => {
    if (!timer || timer.pausedLeft != null) return
    const id = setTimeout(() => {
      navigator.vibrate?.([200, 80, 200])
      completeSet()
    }, Math.max(0, timer.endsAt - Date.now()))
    return () => clearTimeout(id)
  }, [timer, completeSet])

  const fmt = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}`)

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mini ? 'Mini session' : 'Guided session'}
      className="takeover-in fixed inset-0 z-50 flex flex-col bg-cream text-ink-900"
      style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'max(env(safe-area-inset-bottom), 1rem)' }}
    >
      {/* Top: exit, move counter, one segment per move filling by sets. */}
      <div className="px-4 pt-3">
        <div className="flex items-center justify-between gap-3">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Pause and close the session"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-cream-deep active:bg-cream-edge"
          >
            <X size={20} aria-hidden="true" />
          </button>
          <p className="numerals text-label font-bold">
            {mini ? 'Mini · ' : ''}Move {index + 1} of {items.length}
          </p>
          <p className="numerals w-11 text-right text-label font-bold text-ink-500">
            {Math.round((doneSets / totalSets) * 100)}%
          </p>
        </div>
        <div className="mt-3 flex gap-1" aria-hidden="true">
          {items.map((it, i) => {
            const f = Math.min(setsDone[it.key] ?? 0, it.sets) / it.sets
            return (
              <div key={it.key} className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream-edge">
                <div
                  className={`h-full origin-left rounded-full transition-transform duration-500 [transition-timing-function:var(--ease-out)] ${i === index ? 'bg-ink-900' : 'bg-forest'}`}
                  style={{ transform: `scaleX(${f})` }}
                />
              </div>
            )
          })}
        </div>
      </div>

      {rest ? (
        // Rest: the whole screen is the clock. Next move previewed so she's ready.
        <div key="rest" className="fade-in flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
          {/* Mounted fresh each rest: she celebrates the set, then drinks until the clock ends. */}
          <Posy mood="ready" move="rest" size={176} greet="jump" className="-mb-2 shrink-0" />
          <div className="relative text-forest">
            <Ring fraction={restLeft / rest.total} size={208} stroke={14} />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-ink-900">
              <span className="text-label font-bold text-ink-500">Rest</span>
              <span className="numerals font-display text-[72px] font-extrabold leading-none" role="timer" aria-live="off">
                {fmt(restLeft)}
              </span>
            </div>
          </div>
          <p className="text-[17px] font-medium">
            Up next: <strong className="font-bold">{item.name}</strong>
            {done < item.sets ? `, set ${done + 1} of ${item.sets}` : ''}
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setRest({ ...rest, endsAt: rest.endsAt + 15000, total: rest.total + 15 })}
              className="flex min-h-[52px] items-center gap-2 rounded-full bg-cream-deep px-5 text-[15px] font-bold active:scale-[0.97]"
            >
              <Plus size={18} aria-hidden="true" /> 15s
            </button>
            <button
              type="button"
              onClick={() => setRest(null)}
              className="flex min-h-[52px] items-center gap-2 rounded-full bg-ink-900 px-6 text-[15px] font-bold text-white active:scale-[0.97]"
            >
              <SkipForward size={18} aria-hidden="true" /> Skip rest
            </button>
          </div>
        </div>
      ) : (
        <div
          key={item.key}
          className={`${direction === 'next' ? 'slide-in-next' : 'slide-in-prev'} flex flex-1 flex-col overflow-y-auto px-5 pt-6`}
        >
          <div className="flex items-center gap-3">
            <span className={`h-3 w-3 rounded-full ${item.accent}`} aria-hidden="true" />
            <span className="text-label font-bold text-ink-500">{item.muscleLabel}</span>
          </div>
          <h2 className="mt-2 font-display text-[34px] font-extrabold leading-[1.05] tracking-tight">{item.name}</h2>

          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="min-w-0 space-y-4">
            <div>
              <p className="text-label font-bold text-ink-500">Set</p>
              <p className="numerals font-display text-[64px] font-extrabold leading-none">
                {Math.min(done + 1, item.sets)}
                <span className="text-[28px] text-ink-500">/{item.sets}</span>
              </p>
            </div>
            <div>
              <p className="text-label font-bold text-ink-500">Target</p>
              <p className="font-display text-2xl font-extrabold leading-tight">{item.reps}</p>
            </div>
            </div>
            {/* She does the move with you. On a timed move she starts and pauses with the clock. */}
            <Posy
              mood="strong"
              move={item.move}
              moving={timed == null || (timer != null && timer.pausedLeft == null)}
              size={212}
              className="-mr-2 shrink-0"
            />
          </div>

          <p className="mt-4 text-[17px] font-bold leading-snug text-forest">
            {cheer(doneSets, totalSets, done + 1 >= item.sets, movesLeft)}
          </p>

          {item.cues.length > 0 && (
            <ul className="mt-5 space-y-2 rounded-chip bg-white p-4 text-[15px] leading-snug">
              {item.cues.slice(0, 3).map((cue) => (
                <li key={cue} className="flex gap-2">
                  <Check size={16} aria-hidden="true" className="mt-1 shrink-0 text-forest" />
                  {cue}
                </li>
              ))}
            </ul>
          )}
          <a
            href={item.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex min-h-[44px] items-center gap-1 self-start text-label font-bold underline underline-offset-4"
          >
            See how it&rsquo;s done
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      )}

      {/* Bottom: one obvious thing to press. */}
      {!rest && (
        <div className="space-y-2 px-4 pt-3">
          {timed != null && (
            <div className="flex items-center gap-3 rounded-chip bg-white p-3">
              <div className="relative text-forest">
                <Ring fraction={timer ? timerLeft / timer.total : 1} size={52} stroke={6} />
                <span className="numerals absolute inset-0 flex items-center justify-center text-label font-bold text-ink-900">
                  {fmt(timerLeft)}
                </span>
              </div>
              <p className="flex-1 text-label font-medium">
                {timer ? 'Timer running. It ticks the set off when it ends.' : 'Timed move. Start the clock and just hold on.'}
              </p>
              <button
                type="button"
                aria-label={timer && timer.pausedLeft == null ? 'Pause timer' : 'Start timer'}
                onClick={() => {
                  if (!timer) setTimer({ endsAt: Date.now() + timed * 1000, total: timed })
                  else if (timer.pausedLeft == null) setTimer({ ...timer, pausedLeft: timerLeft })
                  else setTimer({ ...timer, endsAt: Date.now() + timer.pausedLeft * 1000, pausedLeft: undefined })
                }}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-forest text-white active:scale-[0.94]"
              >
                {timer && timer.pausedLeft == null ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={completeSet}
            className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-full bg-sun font-display text-xl font-extrabold text-ink-900 transition-transform duration-200 active:scale-[0.97]"
          >
            <Check size={24} strokeWidth={3} aria-hidden="true" />
            {done + 1 >= item.sets && index === items.length - 1 ? 'Finish session' : `Set ${Math.min(done + 1, item.sets)} done`}
          </button>
          <div className="flex justify-between">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => goTo(index - 1)}
              className="flex min-h-[44px] items-center gap-1 px-2 text-label font-bold text-ink-500 disabled:opacity-30"
            >
              <ArrowLeft size={16} aria-hidden="true" /> Previous
            </button>
            {index < items.length - 1 && (
              <button
                type="button"
                onClick={() => goTo(index + 1)}
                className="flex min-h-[44px] items-center gap-1 px-2 text-label font-bold text-ink-500"
              >
                Skip move <SkipForward size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body
  )
}
