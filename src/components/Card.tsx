import { HTMLAttributes } from 'react'
import { Tone, TONE_SURFACE, edgeFor } from './tones'

type CardProps = HTMLAttributes<HTMLDivElement> & { tone?: Tone }

export function Card({ tone = 'white', className = '', children, ...rest }: CardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-block p-5 ${TONE_SURFACE[tone]} ${edgeFor(tone)} ${className}`}
      {...rest}
    >
      {/* display:contents keeps this span invisible to layout — it only exists so
          RTL's getByText resolves to this div (its only real child) instead of the
          bare text node. Don't remove without checking Card.test.tsx. */}
      <span className="contents">{children}</span>
    </div>
  )
}
