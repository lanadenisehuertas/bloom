import { CSSProperties, useEffect, useRef } from 'react'
import type { CyclePhase } from '../../domain/cycle'
import { createLoop } from './glide'
import { sheetUrl } from './motion'

/** Posy, the app's mascot. Same pictures and same rules as in the app (see "Posy,
 *  the mascot" in the app's design notes): her mood follows the phase, she is never
 *  sad, and there is one Posy on a screen at a time. Her sheets are copies from the
 *  app's `src/assets/posy`; change the 3D model there, never the pictures here. */
const CLIPS = {
  wave: { sheet: 'wave-ready', spans: 6, steps: 3, ms: 1800 },
  jump: { sheet: 'jump-proud', spans: 4, steps: 4, ms: 1000 },
}

const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2

/** Plays one movement when she comes into view, and again when you point at her. */
export function PosyClip({ clip, alt, className = '' }: { clip: keyof typeof CLIPS; alt?: string; className?: string }) {
  const { sheet, spans, steps, ms } = CLIPS[clip]
  const count = spans * steps + 1
  const cols = Math.ceil(Math.sqrt(count))
  const rows = Math.ceil(count / cols)
  const box = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = box.current
    if (!el || !('IntersectionObserver' in window)) return
    if (!window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) return
    let elapsed = 0
    const show = (t: number) => {
      const i = Math.min(Math.floor(t * spans), spans - 1)
      const frame = i * steps + Math.round(ease(t * spans - i) * steps)
      el.style.backgroundPosition = `${((frame % cols) / (cols - 1)) * 100}% ${(Math.floor(frame / cols) / (rows - 1)) * 100}%`
    }
    const loop = createLoop((dt) => {
      elapsed += dt * 1000
      const done = elapsed >= ms
      show(done ? 0 : elapsed / ms)
      if (done) elapsed = 0
      return done
    })
    let wait = 0
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seen.disconnect()
        const image = new Image()
        image.src = sheetUrl(sheet)
        // Let the rest of the section settle first.
        image.decode().then(() => (wait = window.setTimeout(loop.run, 700)), () => {})
      },
      { threshold: 0.7 }
    )
    seen.observe(el)
    el.addEventListener('pointerenter', loop.run)
    return () => {
      seen.disconnect()
      clearTimeout(wait)
      loop.stop()
      el.removeEventListener('pointerenter', loop.run)
    }
  }, [sheet, spans, steps, ms, cols, rows])

  return (
    <span
      ref={box}
      role={alt ? 'img' : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
      className={`posy block aspect-square ${className}`}
      style={{ backgroundImage: `url("${sheetUrl(sheet)}")`, backgroundSize: `${cols * 100}% ${rows * 100}%` }}
    />
  )
}

const MOODS = ['ready', 'strong', 'cozy', 'calm'] as const

/** The app's own pairing of phase and mood (`mascotMood`), for a normal training day. */
const MOOD: Record<CyclePhase, (typeof MOODS)[number]> = {
  menstrual: 'cozy', follicular: 'ready', ovulation: 'strong', luteal: 'calm',
}

/** Posy as she is in a phase. Moods crossfade, and she laughs when you point at her. */
export function PosyMood({ phase, className = '' }: { phase: CyclePhase; className?: string }) {
  return (
    <span aria-hidden="true" className={`posy-moods relative block aspect-square ${className}`}>
      {MOODS.map((mood) => (
        <span
          key={mood}
          data-active={mood === MOOD[phase]}
          className="posy posy-mood absolute inset-0"
          style={{ backgroundImage: `url("${sheetUrl(`mood-${mood}`)}")`, backgroundSize: '200% 200%' } as CSSProperties}
        />
      ))}
    </span>
  )
}
