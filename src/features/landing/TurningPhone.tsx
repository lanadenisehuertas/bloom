import { useEffect, useRef } from 'react'
import { createLoop, createSpring } from './glide'

const FRAMES = 25
const REST = 12
const CAN_TURN = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

/** A phone that really turns. It was rendered from 25 angles, one degree apart, and
 *  the pointer picks the angle. Everyone gets the still image; the other angles load
 *  quietly, only with a mouse, and only once the phone is close to the screen. */
export function TurningPhone({ name, alt, width, height, eager = false, className = '' }: {
  name: string
  alt: string
  width: number
  height: number
  eager?: boolean
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = box.current
    const view = canvas.current
    const ctx = window.matchMedia?.(CAN_TURN).matches ? view?.getContext('2d') : null
    if (!el || !view || !ctx || !('IntersectionObserver' in window)) return
    const area = el.closest<HTMLElement>('[data-tilt-area]') ?? el
    const angle = createSpring(REST)
    let target = REST
    let frames: ImageBitmap[] = []
    let cancelled = false

    const loop = createLoop((dt) => {
      const done = angle.step(target, 7, dt, 0.01)
      const f = Math.min(Math.max(angle.x, 0), FRAMES - 1)
      const i = Math.floor(f)
      ctx.globalAlpha = 1
      ctx.clearRect(0, 0, view.width, view.height)
      ctx.drawImage(frames[i], 0, 0, view.width, view.height)
      if (f > i) {
        ctx.globalAlpha = f - i
        ctx.drawImage(frames[i + 1], 0, 0, view.width, view.height)
      }
      el.dataset.turning = ''
      return done
    })
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !frames.length) return
      const r = area.getBoundingClientRect()
      // Whole frames only, so the phone always comes to rest sharp.
      target = Math.round(Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1) * (FRAMES - 1))
      loop.run()
    }
    const onLeave = () => {
      if (!frames.length) return
      target = REST
      loop.run()
    }

    const load = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return
        load.disconnect()
        try {
          // Bitmaps decode off the main thread, so the first turn doesn't stutter.
          const images = await Promise.all(
            Array.from({ length: FRAMES }, async (_, i) => {
              const res = await fetch(`/landing/turn-${name}/${String(i).padStart(2, '0')}.avif`)
              return createImageBitmap(await res.blob())
            })
          )
          if (cancelled) images.forEach((image) => image.close())
          else frames = images
        } catch {
          // No AVIF or no network: the still image is already there.
        }
      },
      { rootMargin: '800px' }
    )
    load.observe(el)
    area.addEventListener('pointermove', onMove)
    area.addEventListener('pointerleave', onLeave)
    return () => {
      cancelled = true
      load.disconnect()
      loop.stop()
      frames.forEach((image) => image.close())
      area.removeEventListener('pointermove', onMove)
      area.removeEventListener('pointerleave', onLeave)
    }
  }, [name])

  return (
    <div ref={box} className={`turning ${className}`}>
      <img src={`/landing/phone-${name}.webp`} alt={alt} width={width} height={height} loading={eager ? 'eager' : 'lazy'} className="block h-auto w-full" />
      <canvas ref={canvas} aria-hidden="true" width={width} height={height} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
