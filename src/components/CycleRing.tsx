import { CyclePhase } from '../domain/cycle'

/**
 * Her cycle as a ring: one arc per phase, sized from HER learned lengths, with a
 * dot on today. Everything on it is data — the arc lengths come from her period
 * and cycle averages, not a textbook 28-day picture.
 */
const PHASE_STROKE: Record<CyclePhase, string> = {
  menstrual: '#C42557', // rose
  follicular: '#86DCB6', // mint
  ovulation: '#FFC53D', // sun
  luteal: '#A292FF', // lilac
}

export function CycleRing({
  cycleDay,
  cycleLength,
  periodLength,
  size = 96,
}: {
  cycleDay: number
  cycleLength: number
  periodLength: number
  size?: number
}) {
  const len = Math.max(1, Math.round(cycleLength))
  const ovulationDay = Math.round(cycleLength - 14)
  const r = 40
  const c = 2 * Math.PI * r
  const gap = 1.5 // px of track left between arcs so phases read as separate

  // [phase, first day, last day] — mirrors detectPhase's boundaries.
  const segments: [CyclePhase, number, number][] = [
    ['menstrual', 1, Math.min(periodLength, len)],
    ['follicular', periodLength + 1, ovulationDay - 1],
    ['ovulation', ovulationDay, ovulationDay],
    ['luteal', ovulationDay + 1, len],
  ]

  const day = Math.min(Math.max(cycleDay, 1), len)
  const angle = ((day - 0.5) / len) * 2 * Math.PI - Math.PI / 2
  const dotX = 50 + r * Math.cos(angle)
  const dotY = 50 + r * Math.sin(angle)

  return (
    // Sits on its own white disc so every phase colour reads on every block colour.
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Cycle day ${day} of about ${len}`}
      className="shrink-0 rounded-full bg-white text-ink-900"
    >
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(23,23,31,0.08)" strokeWidth="9" />
      {segments.map(([phase, from, to], i) => {
        if (to < from) return null
        const start = ((from - 1) / len) * c
        const arcLen = Math.max(((to - from + 1) / len) * c - gap, 1)
        return (
          <circle
            key={phase}
            className="ring-arc"
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={PHASE_STROKE[phase]}
            strokeWidth="9"
            strokeLinecap="butt"
            strokeDasharray={`${arcLen} ${c - arcLen}`}
            transform={`rotate(${(start / c) * 360 - 90} 50 50)`}
            style={{
              ['--arc-len' as string]: `${arcLen}`,
              ['--arc-rest' as string]: `${c - arcLen}`,
              ['--circ' as string]: `${c}`,
              animationDelay: `${i * 110}ms`,
            }}
          />
        )
      })}
      <circle className="ring-dot" cx={dotX} cy={dotY} r="7.5" fill="#17171F" stroke="#fff" strokeWidth="3" />
      <text
        x="50"
        y="49"
        textAnchor="middle"
        className="numerals"
        style={{ font: '800 26px "Nunito Variable", Nunito, sans-serif' }}
        fill="currentColor"
      >
        {day}
      </text>
      <text
        x="50"
        y="64"
        textAnchor="middle"
        style={{ font: '700 10px "DM Sans Variable", "DM Sans", sans-serif', letterSpacing: '0.04em' }}
        fill="currentColor"
        opacity="0.75"
      >
        OF {len}
      </text>
    </svg>
  )
}
