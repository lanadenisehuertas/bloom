import { RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createGlide, createLoop, createSpring } from './glide'
import { CYCLE_DAYS } from './phases'

/** Plays each [data-reveal] block once, when it scrolls into view. The animations
 *  live in landing.css and only exist while the root has data-motion, so with
 *  reduced motion or an old browser every block is simply in its finished state. */
export function useScrollReveal() {
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = root.current
    if (!el || !('IntersectionObserver' in window)) return
    if (!window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) return
    el.dataset.motion = 'on'
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // Blocks already above the screen (a reload halfway down) count as seen.
          if (!e.isIntersecting && e.boundingClientRect.top > 0) continue
          ;(e.target as HTMLElement).dataset.seen = ''
          observer.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -22% 0px' }
    )
    el.querySelectorAll('[data-reveal]').forEach((b) => observer.observe(b))
    return () => {
      observer.disconnect()
      delete el.dataset.motion
    }
  }, [])
  return root
}

/** True while none of the matching elements are on screen. */
export function useNoneVisible(selector: string) {
  const [clear, setClear] = useState(false)
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const visible = new Set<Element>()
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)))
      setClear(visible.size === 0)
    })
    document.querySelectorAll(selector).forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [selector])
  return clear
}

/** Turns each phone toward the pointer, as if you were tipping it in your hand.
 *  Hovering anywhere in a [data-tilt-area] moves the phone inside it; other phones
 *  answer to their own box. Mouse only, and never with reduced motion. */
export function useTilt(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return
    const stops = [...(root.current?.querySelectorAll<HTMLElement>('.tilt') ?? [])].map((phone) => {
      const area = phone.closest<HTMLElement>('[data-tilt-area]') ?? phone.parentElement!
      // The tap calendar turns less, so its days stay easy to hit.
      const max = Number(phone.dataset.tilt ?? 18)
      const x = createSpring(0)
      const y = createSpring(0)
      let toX = 0
      let toY = 0
      const loop = createLoop((dt) => {
        const done = [x.step(toX, 7, dt, 0.01), y.step(toY, 7, dt, 0.01)].every(Boolean)
        const angle = Math.hypot(x.x, y.x)
        // One turn around a tilted axis. It leaves `transform` free for the scroll motion.
        phone.style.rotate = angle ? `${(x.x / angle).toFixed(3)} ${(y.x / angle).toFixed(3)} 0 ${angle.toFixed(2)}deg` : ''
        phone.toggleAttribute('data-tilted', angle > 0)
        return done
      })
      const aim = (nextX: number, nextY: number) => {
        toX = nextX
        toY = nextY
        loop.run()
      }
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        const r = area.getBoundingClientRect()
        aim(-((e.clientY - r.top) / r.height - 0.5) * max, ((e.clientX - r.left) / r.width - 0.5) * 2 * max)
      }
      const onLeave = () => aim(0, 0)
      area.addEventListener('pointermove', onMove)
      area.addEventListener('pointerleave', onLeave)
      return () => {
        loop.stop()
        area.removeEventListener('pointermove', onMove)
        area.removeEventListener('pointerleave', onLeave)
      }
    })
    return () => stops.forEach((stop) => stop())
  }, [root])
}

/** A wave of petals that follows the pointer around a flower. */
export function useRipple(svg: RefObject<SVGSVGElement | null>) {
  useEffect(() => {
    const el = svg.current
    const area = el?.parentElement
    if (!el || !area || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return
    const glide = createGlide(el, { ripple: 0.09 })
    const onMove = (e: PointerEvent) => {
      const matrix = e.pointerType === 'mouse' && el.getScreenCTM()
      if (!matrix) return
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      const r = Math.hypot(p.x, p.y)
      glide.hover(r > 30 && r < 230 ? ((Math.atan2(p.y, p.x) / (2 * Math.PI) + 1.25) % 1) * CYCLE_DAYS : null)
    }
    const onLeave = () => glide.hover(null)
    // The phone sits on top of the hero flower, so listen on the box around both.
    area.addEventListener('pointermove', onMove)
    area.addEventListener('pointerleave', onLeave)
    return () => {
      glide.stop()
      area.removeEventListener('pointermove', onMove)
      area.removeEventListener('pointerleave', onLeave)
    }
  }, [svg])
}

/** Where Posy's pictures live. */
export const sheetUrl = (name: string) => `/landing/posy/${name}.webp`
