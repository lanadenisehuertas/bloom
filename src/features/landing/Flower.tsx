import { memo } from 'react'
import { CYCLE_DAYS, dayPlan } from './phases'

const INNER = 46
const OUTER = 200

/** One petal per cycle day. Its length is that day's share of the usual reps, so
 *  the flower is also the chart. */
function petalPath(day: number) {
  const tip = INNER + (OUTER - INNER) * (dayPlan(day).repShare / 100)
  const mid = INNER + (tip - INNER) * 0.45
  return `M0 ${-INNER}C27 ${-mid} 27 ${-tip} 0 ${-tip}C-27 ${-tip} -27 ${-mid} 0 ${-INNER}Z`
}

/** createGlide scales these petals, so leave their `transform` to it. */
export const Petals = memo(function Petals({ opening = false }: { opening?: boolean }) {
  const days = Array.from({ length: CYCLE_DAYS }, (_, i) => i + 1)
  return (
    <g>
      {days.map((day) => {
        const angle = ((day - 0.5) / CYCLE_DAYS) * 360
        return (
          <g key={day} transform={`rotate(${angle})`}>
            <path
              d={petalPath(day)}
              fill={dayPlan(day).stop.fill}
              stroke="#FFF6EC"
              strokeWidth={2.5}
              data-petal
              className={opening ? 'landing-petal' : undefined}
              style={opening ? { animationDelay: `${day * 24}ms` } : undefined}
            />
          </g>
        )
      })}
    </g>
  )
})

/** Small five-petal Bloom mark, the same flower as the app's welcome screen. */
export function BloomMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      {['#C42557', '#FFC53D', '#86DCB6', '#7CC6FF', '#A292FF'].map((fill, i) => (
        <ellipse key={fill} cx="50" cy="27" rx="14" ry="22" fill={fill} transform={`rotate(${i * 72} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="11" fill="#FFF6EC" />
    </svg>
  )
}

/** Scalloped sticker. Holds one true fact, never decoration on its own. */
export function Seal({ lines, className = '' }: { lines: [string, string]; className?: string }) {
  return (
    <svg viewBox="-60 -60 120 120" className={className} role="img" aria-label={lines.join(' ')}>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2
        return <circle key={i} cx={Math.cos(a) * 46} cy={Math.sin(a) * 46} r="11" fill="#FFC53D" />
      })}
      <circle r="49" fill="#FFC53D" />
      <g aria-hidden="true" textAnchor="middle" fill="#17171F" className="font-display" style={{ fontWeight: 800, fontSize: 18 }}>
        <text y="-3">{lines[0]}</text>
        <text y="18">{lines[1]}</text>
      </g>
    </svg>
  )
}
