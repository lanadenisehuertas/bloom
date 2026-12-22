import { CYCLE_DAYS } from './phases'

/** A critically damped spring: it eases in as well as out and never overshoots.
 *  Solved exactly, so it moves the same at 30, 60 and 120 frames a second. */
export function createSpring(start: number) {
  let x = start
  let v = 0
  return {
    get x() {
      return x
    },
    set(value: number) {
      x = value
      v = 0
    },
    /** Moves toward `target`; `speed` is roughly how many times a second it could
     *  catch up. Returns true once it has arrived. */
    step(target: number, speed: number, dt: number, rest = 0.004) {
      const j = v + speed * (x - target)
      const decay = Math.exp(-speed * dt)
      x = target + (x - target + j * dt) * decay
      v = (v - speed * j * dt) * decay
      if (Math.abs(x - target) > rest || Math.abs(v) > rest * 10) return false
      x = target
      v = 0
      return true
    },
  }
}

/** Runs `step` every frame until it says it is done. */
export function createLoop(step: (dt: number) => boolean) {
  let frame = 0
  let last = 0
  const tick = (now: number) => {
    const dt = Math.min(now - last, 50) / 1000
    last = now
    frame = step(dt) ? 0 : requestAnimationFrame(tick)
  }
  return {
    run() {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    },
    stop() {
      cancelAnimationFrame(frame)
      frame = 0
    },
  }
}

const around = (d: number) => ((((d + CYCLE_DAYS / 2) % CYCLE_DAYS) + CYCLE_DAYS) % CYCLE_DAYS) - CYCLE_DAYS / 2
const swell = (d: number, spread: number) => Math.exp(-(around(d) ** 2) / spread)

interface GlideOptions {
  /** Called with the position the eye sees, so text changes as the handle arrives. */
  onMove?: (pos: number) => void
  /** How much petals grow near the handle, and near the pointer. */
  wave?: number
  ripple?: number
}

/** Moves a flower without React. The handle springs toward its target, and petals
 *  swell around it and around the pointer as one travelling wave. It draws straight
 *  to the SVG and only runs while something is still moving. */
export function createGlide(svg: SVGSVGElement, { onMove, wave = 0, ripple = 0.05 }: GlideOptions = {}) {
  const petals = [...svg.querySelectorAll<SVGPathElement>('[data-petal]')]
  const handle = svg.querySelector('[data-handle]')
  const instant = !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches
  const at = createSpring(0)
  const pointer = createSpring(0)
  const lift = createSpring(0)
  let target = 0
  let pointerTarget = 0
  let liftTarget = 0
  let speed = 9
  let placed = false

  function draw() {
    const pos = at.x
    handle?.setAttribute('transform', `rotate(${((pos / CYCLE_DAYS) * 360).toFixed(2)})`)
    petals.forEach((p, i) => {
      const scale = 1 + wave * swell(i + 0.5 - pos, 3) + ripple * lift.x * swell(i + 0.5 - pointer.x, 7)
      const next = `scale(${scale.toFixed(4)})`
      // Most petals are at rest; leave those alone.
      if (p.getAttribute('transform') !== next) p.setAttribute('transform', next)
    })
    onMove?.(((pos % CYCLE_DAYS) + CYCLE_DAYS) % CYCLE_DAYS)
  }

  const loop = createLoop((dt) => {
    const done = [at.step(target, speed, dt), pointer.step(pointerTarget, 12, dt), lift.step(liftTarget, 7, dt)]
    draw()
    return done.every(Boolean)
  })

  return {
    /** Position in days from the start of the cycle: 0 to 28, fractions allowed.
     *  `held` is for a finger or mouse on the handle, which should barely lag. */
    to(pos: number, held = false) {
      if (!placed || instant) {
        placed = true
        target = pos
        at.set(pos)
        return draw()
      }
      speed = held ? 26 : 9
      target = at.x + around(pos - at.x) // the short way round
      loop.run()
    },
    hover(pos: number | null) {
      if (instant) return
      if (pos !== null) {
        if (lift.x < 0.02) pointer.set(pos)
        pointerTarget = pointer.x + around(pos - pointer.x)
      }
      liftTarget = pos === null ? 0 : 1
      loop.run()
    },
    stop: loop.stop,
  }
}
