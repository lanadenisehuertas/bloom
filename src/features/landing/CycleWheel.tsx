import { CSSProperties, KeyboardEvent, PointerEvent, useCallback, useEffect, useRef, useState } from 'react'
import { useCountUp } from '../../hooks/useCountUp'
import { Petals } from './Flower'
import { createGlide } from './glide'
import { TodayPhone } from './Phone'
import { CYCLE_DAYS, STOPS, dayAtPos, dayPlan, posAtProgress, progressAtPos } from './phases'
import { PosyMood } from './Posy'
import { Stack } from './Stack'

// Narrow windows wrap the title and the pills, so they need more height to fit.
const PIN_QUERY = ['(min-width: 1200px) and (min-height: 700px)', '(min-width: 1024px) and (min-height: 820px)']
  .map((size) => `${size} and (prefers-reduced-motion: no-preference)`)
  .join(', ')

/** True where the section pins and scroll turns the wheel. Phones, short windows
 *  and reduced motion get the same wheel without the pin. */
function usePinned() {
  const [pinned, setPinned] = useState(() => window.matchMedia?.(PIN_QUERY).matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.(PIN_QUERY)
    if (!mq) return
    const update = () => setPinned(mq.matches)
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return pinned
}

/** On its own so the count re-renders one number, not the whole section. */
function CountUp({ value }: { value: number }) {
  return useCountUp(value, 900)
}

const TINTS = [...new Set(STOPS.map((s) => s.tint))]

export function CycleWheel() {
  const section = useRef<HTMLElement>(null)
  const wheel = useRef<SVGSVGElement>(null)
  const glide = useRef<ReturnType<typeof createGlide> | null>(null)
  const aim = useRef(2.5) // where the wheel is heading, in days; starts on day 3
  const dragging = useRef(false)
  const pinned = usePinned()
  const [day, setDay] = useState(3)
  const { stop, change, repShare, restSeconds } = dayPlan(day)

  useEffect(() => {
    // The day follows the handle, not the scroll, so number, text and phone all
    // change at the moment the handle gets there.
    const g = createGlide(wheel.current!, { wave: 0.09, onMove: (pos) => setDay(dayAtPos(pos)) })
    g.to(aim.current)
    glide.current = g
    return () => g.stop()
  }, [])

  useEffect(() => {
    if (!pinned) return
    const onScroll = () => {
      const el = section.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) return
      const pos = posAtProgress(-rect.top / (rect.height - window.innerHeight))
      aim.current = pos
      glide.current?.to(pos, dragging.current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pinned])

  /** While pinned, the scroll position owns the day, so every other control moves
   *  the scroll. That way scrolling and tapping can never disagree. */
  const goTo = useCallback(
    (pos: number, smooth = false) => {
      const el = section.current
      aim.current = pos
      if (!pinned || !el) return glide.current?.to(pos, dragging.current)
      const rect = el.getBoundingClientRect()
      window.scrollTo({
        top: window.scrollY + rect.top + progressAtPos(pos) * (rect.height - window.innerHeight),
        behavior: smooth ? 'smooth' : 'instant',
      })
    },
    [pinned]
  )

  function posFromPointer(e: PointerEvent) {
    const r = wheel.current!.getBoundingClientRect()
    const x = e.clientX - (r.left + r.width / 2)
    const y = e.clientY - (r.top + r.height / 2)
    if (Math.hypot(x, y) < r.width * 0.1) return null
    return ((Math.atan2(y, x) / (2 * Math.PI) + 1.25) % 1) * CYCLE_DAYS
  }

  function onPointerDown(e: PointerEvent<SVGSVGElement>) {
    const pos = posFromPointer(e)
    if (pos == null) return
    // On touch only the handle drags, so a swipe over the petals still scrolls.
    const onHandle = (e.target as Element).closest('[data-handle]') != null
    if (e.pointerType === 'mouse' || onHandle) {
      dragging.current = true
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    if (!onHandle) goTo(pos)
  }

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    const pos = posFromPointer(e)
    if (e.pointerType === 'mouse') glide.current?.hover(dragging.current ? null : pos)
    if (dragging.current && pos != null) goTo(pos)
  }

  function onKeyDown(e: KeyboardEvent) {
    // Count from where the wheel is heading, so quick presses all land.
    const day = dayAtPos(aim.current)
    const wrap = (d: number) => ((d - 1 + CYCLE_DAYS) % CYCLE_DAYS) + 1
    const next = {
      ArrowRight: wrap(day + 1), ArrowUp: wrap(day + 1),
      ArrowLeft: wrap(day - 1), ArrowDown: wrap(day - 1),
      Home: 1, End: CYCLE_DAYS,
    }[e.key]
    if (next == null) return
    e.preventDefault()
    goTo(next - 0.5)
  }

  return (
    <section
      ref={section}
      id="sync"
      aria-labelledby="sync-title"
      className="relative"
      style={{ height: pinned ? '430vh' : undefined }}
    >
      <div className={pinned ? 'sticky top-0 flex h-svh items-center overflow-hidden' : 'relative py-16 lg:py-28'}>
        {TINTS.map((tint) => (
          <div key={tint} aria-hidden="true" className="landing-tint absolute inset-0" data-active={tint === stop.tint} style={{ backgroundColor: tint }} />
        ))}
        <div className="landing-wrap relative lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-center lg:gap-x-10">
          <div>
          <h2 id="sync-title" className="landing-h2">One petal for each day of your cycle</h2>
          <p className="mt-3 max-w-[38em]">
            Short petals mean fewer reps. {pinned ? 'Scroll, drag the flower or tap a phase.' : 'Tap a petal, drag the dot or pick a phase.'}
          </p>

          <div role="group" aria-label="Jump to a phase" className="mt-5 flex flex-wrap gap-2">
            {STOPS.map((s) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={s.key === stop.key}
                onClick={() => goTo(s.day - 0.5, true)}
                style={{ '--tint': s.fill } as CSSProperties}
                className={`landing-pill inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-ink-900 px-4 text-[16px] font-bold transition-[transform,background-color,color] duration-500 active:scale-[0.97] ${
                  s.key === stop.key ? 'bg-ink-900 text-white' : 'bg-white text-ink-900'
                }`}
              >
                <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full border border-white" style={{ backgroundColor: s.fill }} />
                {s.label}
              </button>
            ))}
          </div>

          <div className="mt-6 grid items-center gap-6 md:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10">
            <div
              role="slider"
              tabIndex={0}
              aria-label="Cycle day"
              aria-valuemin={1}
              aria-valuemax={CYCLE_DAYS}
              aria-valuenow={day}
              aria-valuetext={`Day ${day}, ${stop.label}. ${change}. ${restSeconds} seconds of rest.`}
              onKeyDown={onKeyDown}
              className="mx-auto w-full max-w-[340px] rounded-full lg:max-w-[min(440px,50vh)]"
            >
              <svg
                ref={wheel}
                viewBox="-224 -224 448 448"
                aria-hidden="true"
                className="block w-full cursor-grab select-none will-change-transform active:cursor-grabbing"
                style={{ touchAction: 'pan-y' }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={() => (dragging.current = false)}
                onPointerCancel={() => (dragging.current = false)}
                onPointerLeave={() => glide.current?.hover(null)}
              >
                <Petals />
                <circle r="50" fill="#17171F" />
                <g textAnchor="middle" fill="#fff" className="numerals font-display" style={{ fontWeight: 800 }}>
                  <text y="-16" fontSize="16">Day</text>
                  <text y="22" fontSize="40">{day}</text>
                </g>
                <g data-handle style={{ touchAction: 'none' }}>
                  <circle cy="-198" r="36" fill="transparent" />
                  <circle cy="-198" r="17" fill="#17171F" stroke="#fff" strokeWidth="5" />
                </g>
              </svg>
            </div>

            <div>
              <Stack
                active={stop.key}
                items={STOPS.map((s) => [
                  s.key,
                  <>
                    <h3 className="font-display text-[34px] font-extrabold leading-none tracking-tight">{s.label}</h3>
                    <p className="mt-2 text-[17px] font-medium leading-snug text-ink-700">{s.meaning}</p>
                    <p className="mt-4 text-[18px] leading-snug">{s.body}</p>
                  </>,
                ])}
              />
              <dl className="mt-5 flex gap-8">
                <div className="flex flex-col-reverse">
                  <dt className="mt-1 text-[16px] font-medium">of your usual reps</dt>
                  <dd className="numerals font-display text-[52px] font-extrabold leading-none tracking-tight"><CountUp value={repShare} />%</dd>
                </div>
                <div className="flex flex-col-reverse">
                  <dt className="mt-1 text-[16px] font-medium">rest between sets</dt>
                  <dd className="numerals font-display text-[52px] font-extrabold leading-none tracking-tight"><CountUp value={restSeconds} />s</dd>
                </div>
              </dl>
              <div className="mt-4 flex items-center gap-2">
                <PosyMood phase={stop.phase} className="w-[104px] shrink-0" />
                <p data-testid="plan-change" className="flex-1 rounded-chip bg-white px-4 py-3 text-[17px] font-bold">{change}</p>
              </div>
            </div>

          </div>
          </div>
          <TodayPhone day={day} className="mx-auto w-[300px] max-lg:mt-10" />
        </div>
      </div>
    </section>
  )
}
