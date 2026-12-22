import { useEffect, useRef, useState } from 'react'

/** About 30 frames a second: smooth for a cartoon, half the battery of 60. */
const FRAME_MS = 32

export const prefersStill = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)

/**
 * Progress from 0 to 1 through `ms`. Pausing keeps her place, so resuming a timer
 * carries on mid-rep. `id` restarts the clock when the animation changes.
 */
export function usePosyClock(id: string | null, ms: number, running: boolean, loop: boolean): number {
  const [phase, setPhase] = useState(0)
  const elapsed = useRef(0)

  useEffect(() => {
    elapsed.current = 0
    setPhase(0)
  }, [id])

  useEffect(() => {
    if (!id || !running || prefersStill()) return
    let last = -1
    let painted = 0
    let frame = requestAnimationFrame(function tick(now) {
      if (last < 0) last = painted = now
      // A hidden tab stops the clock; don't leap ahead when it comes back.
      elapsed.current += Math.min(Math.max(now - last, 0), 100)
      last = now
      const done = !loop && elapsed.current >= ms
      if (done || now - painted >= FRAME_MS) {
        painted = now
        setPhase(done ? 1 : (elapsed.current % ms) / ms)
      }
      if (!done) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [id, ms, running, loop])

  return phase
}
