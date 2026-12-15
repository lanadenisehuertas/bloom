import { useId } from 'react'
import type { MascotMood, MascotReaction } from '../domain/mascot'
import './mascot.css'

type MascotProps = {
  mood: MascotMood
  reaction?: MascotReaction | null
  size?: number
  title?: string
  className?: string
}

export function Mascot({ mood, reaction = null, size = 160, title, className }: MascotProps) {
  const id = useId().replace(/:/g, '')
  const gradient = (name: string) => `url(#${id}-${name})`
  return (
    <svg className={['posy-mascot', className].filter(Boolean).join(' ')} width={size} height={size} viewBox="0 0 160 160"
      role={title ? 'img' : undefined} aria-label={title || undefined} aria-hidden={title ? undefined : true}
      data-mood={mood} data-reaction={reaction ?? undefined} xmlns="http://www.w3.org/2000/svg">
      <defs>
        {[
          ['pink', '#FFB4CD', '#FF7BA9', '#E95C91'], ['yellow', '#FFE29A', '#FFC53D', '#E9A31D'],
          ['sky', '#BCE5FF', '#7CC6FF', '#55A8E8'], ['lilac', '#CDC4FF', '#A292FF', '#8270DF'],
          ['coral', '#FFB495', '#FF7F4D', '#E76236'], ['mint', '#C4F4DD', '#86DCB6', '#58BA91'],
          ['face', '#FFFDF6', '#FFF1D9', '#EECFAA'],
        ].map(([name, light, mid, dark]) => (
          <radialGradient key={name} id={`${id}-${name}`} cx="32%" cy="22%" r="80%">
            <stop stopColor={light} /><stop offset="0.58" stopColor={mid} /><stop offset="1" stopColor={dark} />
          </radialGradient>
        ))}
      </defs>
      <ellipse className="posy-shadow" cx="80" cy="150" rx="30" ry="4" fill="#234D40" opacity=".18" />
      <g className="posy-reaction"><g className="posy-figure">
        <g className="posy-foot posy-foot-left"><ellipse cx="71" cy="144" rx="8.5" ry="6.5" fill={gradient('mint')} /></g>
        <g className="posy-foot posy-foot-right"><ellipse cx="89" cy="144" rx="8.5" ry="6.5" fill={gradient('mint')} /></g>
        <ellipse cx="80" cy="127" rx="19" ry="20" fill={gradient('mint')} />
        <g className="posy-head">
          <g className="posy-petals">
            {/* One petal hangs under the chin like a collar, leaving the sides clear for her arms. */}
            <ellipse cx="80" cy="98" rx="27" ry="19" fill={gradient('lilac')} />
            <circle cx="47" cy="75" r="24" fill={gradient('coral')} />
            <circle cx="113" cy="75" r="24" fill={gradient('sky')} />
            <circle cx="59" cy="36" r="24" fill={gradient('pink')} />
            <circle cx="101" cy="36" r="24" fill={gradient('yellow')} />
          </g>
          <circle cx="80" cy="64" r="41" fill={gradient('face')} />
          <ellipse cx="65" cy="45" rx="10" ry="4" transform="rotate(-24 65 45)" fill="white" opacity=".48" />
          <ellipse cx="54" cy="79" rx="6.5" ry="4" fill="#FF7BA9" opacity=".38" />
          <ellipse cx="106" cy="79" rx="6.5" ry="4" fill="#FF7BA9" opacity=".38" />
          {([['left', 64], ['right', 96]] as const).map(([side, x]) => (
            <g key={side} className={`posy-eye posy-eye-${side}`}>
              <g className="posy-eye-open">
                <ellipse cx={x} cy="68" rx="4.6" ry="6.2" fill="#3A2622" />
                <circle cx={x + 1.5} cy="65.6" r="1.7" fill="white" />
              </g>
              <path className="posy-eye-closed" d={`M${x - 6} 67 q6 6 12 0`} fill="none" stroke="#3A2622" strokeWidth="3" strokeLinecap="round" />
              <path className="posy-eye-happy" d={`M${x - 6} 70 q6 -8 12 0`} fill="none" stroke="#3A2622" strokeWidth="3.2" strokeLinecap="round" />
            </g>
          ))}
          <g className="posy-mouth"><path className="posy-mouth-small" d="M76 78 Q80 82 84 78" fill="none" stroke="#3A2622" strokeWidth="2.8" strokeLinecap="round" /><ellipse className="posy-mouth-sleep" cx="80" cy="81" rx="3" ry="3.6" fill="#3A2622" /><path className="posy-mouth-big" d="M73 77 Q80 89 87 77 Q80 80 73 77" fill="#A84E51" /></g>
        </g>
        {/* In front of the head: a raised hand would otherwise vanish behind a petal. */}
        <g className="posy-arm posy-arm-left"><ellipse cx="64" cy="128" rx="7" ry="13" transform="rotate(30 66 119)" fill={gradient('mint')} /></g>
        <g className="posy-arm posy-arm-right"><ellipse cx="96" cy="128" rx="7" ry="13" transform="rotate(-30 94 119)" fill={gradient('mint')} /></g>
        <g className="posy-cup"><path d="M71 112 h18 l-2.5 17 a3 3 0 0 1 -3 2.5 h-7 a3 3 0 0 1 -3 -2.5z" fill="#FFFFFF" /><path d="M72 118 h16 l-1.6 11 a3 3 0 0 1 -3 2.5 h-6.8 a3 3 0 0 1 -3 -2.5z" fill="#55A8E8" /></g>
      </g></g>
      <g className="posy-sleep" fill="#A292FF" fontFamily="Nunito Variable, sans-serif" fontWeight="900"><text x="124" y="36" fontSize="18">z</text><text x="136" y="21" fontSize="13">z</text></g>
    </svg>
  )
}
