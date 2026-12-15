import { useCallback, useEffect, useRef, useState } from 'react'
import type { MascotMood, MascotReaction } from '../domain/mascot'
import { Mascot } from './Mascot'
import { onPosyReact } from './posyEvents'

/** Longest reaction in mascot.css; after this Posy settles back into her mood. */
const REACTION_MS = 1500

/**
 * Posy as the app uses her: a mood, plus one-shot reactions. Reactions come from
 * `greet` (once, when she appears), from a tap, or from `posyReact()` elsewhere.
 */
export function Posy({
  mood,
  size,
  greet,
  tappable = false,
  className,
}: {
  mood: MascotMood
  size?: number
  greet?: MascotReaction
  tappable?: boolean
  className?: string
}) {
  const [reaction, setReaction] = useState<MascotReaction | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const play = useCallback((next: MascotReaction, delay = 0) => {
    timers.current.forEach(clearTimeout)
    // Clear first, so repeating the same reaction restarts it.
    setReaction(null)
    timers.current = [
      setTimeout(() => setReaction(next), delay + 20),
      setTimeout(() => setReaction(null), delay + 20 + REACTION_MS),
    ]
  }, [])

  useEffect(() => {
    const first = greet ? setTimeout(() => play(greet), 450) : undefined
    const off = onPosyReact(play)
    return () => {
      clearTimeout(first)
      timers.current.forEach(clearTimeout)
      off()
    }
  }, [greet, play])

  const figure = <Mascot mood={mood} reaction={reaction} size={size} className={tappable ? undefined : className} />
  if (!tappable) return figure
  return (
    <button type="button" aria-label="Say hi to Posy" onClick={() => play('giggle')} className={`rounded-block ${className ?? ''}`}>
      {figure}
    </button>
  )
}
