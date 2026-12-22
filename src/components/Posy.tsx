import { useCallback, useEffect, useRef, useState } from 'react'
import type { MascotMood, MascotReaction } from '../domain/mascot'
import { Mascot } from './Mascot'
import { onPosyReact } from './posyEvents'
import { clipSpec, loadPosy, REACTION_MS, reactionClip, type PosyMoveName } from './posyMoves'
import { prefersStill, usePosyClock } from './usePosyClock'

/**
 * Posy as the app uses her: a mood, plus one-shot reactions. Reactions come from
 * `greet` (once, when she appears), from a tap, or from `posyReact()` elsewhere.
 * Give her a `move` and she acts out that exercise for as long as `moving` is true.
 */
export function Posy({
  mood,
  move,
  moving = true,
  bloom,
  size,
  greet,
  tappable = false,
  className,
}: {
  mood: MascotMood
  move?: PosyMoveName
  moving?: boolean
  /** Open her petals one by one when she first appears. */
  bloom?: boolean
  size?: number
  greet?: MascotReaction
  tappable?: boolean
  className?: string
}) {
  const [reaction, setReaction] = useState<MascotReaction | null>(null)
  const [blooming, setBlooming] = useState<'waiting' | 'opening' | null>(() => (bloom && !prefersStill() ? 'waiting' : null))
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const play = useCallback((next: MascotReaction, delay = 0) => {
    timers.current.forEach(clearTimeout)
    // Clear first, so repeating the same reaction restarts it.
    setReaction(null)
    timers.current = [
      setTimeout(() => setReaction(next), delay + 20),
      setTimeout(() => setReaction(null), delay + 20 + REACTION_MS[next]),
    ]
  }, [])

  // Mid-exercise she keeps going; only a greeting may interrupt a move.
  const busy = move != null
  useEffect(() => {
    const first = greet && !blooming ? setTimeout(() => play(greet), bloom ? 0 : 450) : undefined
    const off = busy ? undefined : onPosyReact(play)
    return () => {
      clearTimeout(first)
      timers.current.forEach(clearTimeout)
      setReaction(null)
      off?.()
    }
  }, [greet, play, busy, bloom, blooming])

  useEffect(() => {
    if (greet) void loadPosy(reactionClip(greet, mood))
    void loadPosy(`mood-${mood}`)
  }, [greet, mood])

  useEffect(() => {
    if (blooming === 'opening') {
      const id = setTimeout(() => setBlooming(null), clipSpec('bloom').ms)
      return () => clearTimeout(id)
    }
    if (blooming === 'waiting') {
      let current = true
      void loadPosy('bloom').then(() => current && setBlooming('opening'))
      return () => {
        current = false
      }
    }
  }, [blooming])

  const clock = usePosyClock(
    blooming ? 'bloom' : (reaction ?? move ?? null),
    blooming ? clipSpec('bloom').ms : reaction ? REACTION_MS[reaction] : move ? clipSpec(move).ms : 1000,
    blooming ? blooming === 'opening' : reaction != null || moving,
    !blooming && reaction == null,
  )
  // Reduced motion: hold the working end of the move, which shows it best.
  const phase = move && !reaction && prefersStill() ? (clipSpec(move).pingPong ? 0.5 : 1 / clipSpec(move).spans) : clock

  const figure = (
    <Mascot mood={mood} reaction={reaction} move={reaction ? undefined : move} blooming={blooming != null} phase={phase} size={size} className={tappable ? undefined : className} />
  )
  if (!tappable) return figure
  return (
    <button type="button" aria-label="Say hi to Posy" onClick={() => play('giggle')} className={`rounded-block ${className ?? ''}`}>
      {figure}
    </button>
  )
}
