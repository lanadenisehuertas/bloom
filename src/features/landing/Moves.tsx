import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { EXERCISES } from '../../data/exercises'
import { WORKOUT_DAYS } from '../../data/workoutProgram'
import { applyCyclePhaseModifier } from '../../domain/workoutProgram'
import { createLoop } from './glide'
import { sheetUrl } from './motion'

/** Six moves from the real program. Timings match the app's `posyClips.json`.
 *  A `loop` clip runs through all its pictures; the others go there and back. */
const MOVES = [
  { id: 'goblet-squat', label: 'Squat', sheet: 'gobletSquat', frames: 12, ms: 2400 },
  { id: 'banded-glute-bridge-hold', label: 'Glute bridge', sheet: 'bridgePulse', frames: 12, ms: 1100 },
  { id: 'db-bent-over-row', label: 'Row', sheet: 'row', frames: 12, ms: 2000 },
  { id: 'db-overhead-press', label: 'Overhead press', sheet: 'overheadPress', frames: 12, ms: 2400 },
  { id: 'bicep-curl', label: 'Bicep curl', sheet: 'curl', frames: 12, ms: 2200 },
  { id: 'dead-bug', label: 'Dead bug', sheet: 'deadBug', frames: 25, ms: 5000, loop: 4 },
].map((move) => {
  const day = Object.values(WORKOUT_DAYS).find((d) => d.exercises.some((e) => e.exerciseId === move.id))!
  const { sets, reps } = day.exercises.find((e) => e.exerciseId === move.id)!
  const { name, cues } = EXERCISES.find((e) => e.id === move.id)!
  const easier = applyCyclePhaseModifier(day, 'menstrual').repReductionPct
  return { ...move, name, cues, sets, reps: reps.replace('/side', ' each side').replace(/(\d)-(\d)/, '$1 to $2'), easier }
})

type Move = (typeof MOVES)[number]
const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2

/** Which picture to show, `t` (0 to 1) of the way through one repeat. */
function frameAt({ frames, loop }: Move, t: number) {
  if (!loop) return Math.round(ease(t < 0.5 ? t * 2 : 2 - t * 2) * (frames - 1))
  const steps = (frames - 1) / loop
  const i = Math.min(Math.floor(t * loop), loop - 1)
  return i * steps + Math.round(ease(t * loop - i) * steps)
}

const place = (move: Move, frame: number) => {
  const cols = Math.ceil(Math.sqrt(move.frames))
  const rows = Math.ceil(move.frames / cols)
  return {
    backgroundSize: `${cols * 100}% ${rows * 100}%`,
    backgroundPosition: `${((frame % cols) / (cols - 1)) * 100}% ${(Math.floor(frame / cols) / (rows - 1)) * 100}%`,
  }
}

/** Posy does the picked move until paused. She only moves while she is on screen,
 *  and starts paused for people who asked for less motion. */
export function Moves() {
  const [picked, setPicked] = useState(MOVES[0])
  // The move on stage changes once its pictures are ready, so she never blinks out.
  const [shown, setShown] = useState<Move | null>(null)
  const [playing, setPlaying] = useState(() => !!window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches)
  const [near, setNear] = useState(() => !('IntersectionObserver' in window))
  const [visible, setVisible] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const posy = useRef<HTMLSpanElement>(null)
  // Kept between pauses, so she carries on from where she stopped.
  const progress = useRef({ sheet: '', elapsed: 0 })

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const loading = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px' })
    const watching = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 })
    loading.observe(stage.current!)
    watching.observe(stage.current!)
    return () => {
      loading.disconnect()
      watching.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!near) return
    let stale = false
    const image = new Image()
    // If it can't load, the last move stays on stage.
    image.onload = () => !stale && setShown(picked)
    image.src = sheetUrl(picked.sheet)
    return () => {
      stale = true
    }
  }, [near, picked])

  useEffect(() => {
    if (!shown || !playing || !visible) return
    // Starts from the rest picture.
    if (progress.current.sheet !== shown.sheet) progress.current = { sheet: shown.sheet, elapsed: shown.ms * (shown.loop ? 0.25 : 0.5) }
    const loop = createLoop((dt) => {
      const now = progress.current
      now.elapsed = (now.elapsed + dt * 1000) % shown.ms
      if (posy.current) posy.current.style.backgroundPosition = place(shown, frameAt(shown, now.elapsed / shown.ms)).backgroundPosition
      return false
    })
    loop.run()
    return loop.stop
  }, [shown, playing, visible])

  return (
    <div data-moves className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16">
      <div ref={stage} className="relative overflow-hidden rounded-block bg-forest">
        <span
          ref={posy}
          role="img"
          aria-label={`Posy doing this move: ${(shown ?? picked).name}`}
          className="posy mx-auto block aspect-square w-full max-w-[540px]"
          // At rest she holds the far end of the move, which shows it best.
          style={shown ? { backgroundImage: `url("${sheetUrl(shown.sheet)}")`, ...place(shown, shown.loop ? 6 : shown.frames - 1) } : undefined}
        />
        <button
          type="button"
          onClick={() => setPlaying(!playing)}
          className="absolute right-4 top-4 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-cream px-5 text-[16px] font-bold text-ink-900 transition-[transform,background-color] duration-200 hover:bg-white active:scale-[0.97]"
        >
          {playing ? <Pause size={18} strokeWidth={3} aria-hidden="true" /> : <Play size={18} strokeWidth={3} aria-hidden="true" />}
          {playing ? 'Pause' : 'Play'}
        </button>
      </div>
      <div>
        <div role="group" aria-label="Pick a move" className="flex flex-wrap gap-2">
          {MOVES.map((move) => (
            <button
              key={move.id}
              type="button"
              aria-pressed={move === picked}
              onClick={() => setPicked(move)}
              className={`min-h-[48px] rounded-full border-[3px] border-ink-900 px-4 text-[16px] font-bold transition-[transform,background-color,color] duration-200 active:scale-[0.97] lg:px-5 lg:text-[17px] ${
                move === picked ? 'bg-ink-900 text-white' : 'bg-white hover:bg-cream-deep'
              }`}
            >
              {move.label}
            </button>
          ))}
        </div>
        {/* Sized for the longest move, so picking one never shifts the page. */}
        <div className="mt-7 min-h-[312px] lg:min-h-[340px]">
          <div aria-live="polite"><h3 className="font-display text-[28px] font-extrabold leading-tight lg:text-[36px]">{picked.name}</h3></div>
          <p className="mt-2 font-bold">{picked.sets} sets of {picked.reps}</p>
          <p>On period days: about {picked.easier}% fewer reps</p>
          <ul className="mt-5 space-y-3 border-t-[3px] border-ink-900 pt-5">
            {picked.cues.map((cue) => <li key={cue}>{cue}</li>)}
          </ul>
        </div>
      </div>
    </div>
  )
}
