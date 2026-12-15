import { useEffect, useRef, useState } from 'react'

/** Animates a displayed number toward `value` (ease-out, ~500ms) so a change is
 *  seen happening instead of swapped. Instant under reduced motion. */
export function useCountUp(value: number, duration = 500): number {
  const [shown, setShown] = useState(value)
  const from = useRef(value)

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced || from.current === value || typeof requestAnimationFrame === 'undefined') {
      from.current = value
      setShown(value)
      return
    }
    const start = performance.now()
    const begin = from.current
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min((t - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      setShown(Math.round(begin + (value - begin) * eased))
      if (p < 1) raf = requestAnimationFrame(tick)
      else from.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      from.current = value
    }
  }, [value, duration])

  return shown
}
