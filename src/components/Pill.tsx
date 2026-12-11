import { ReactNode } from 'react'

/** Small status chip ("Done for today", "3-day streak"). Status only, never an
 *  eyebrow above a heading. Sentence case: all-caps chips shouted. */
export function Pill({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-label font-bold ${className}`}
    >
      {children}
    </span>
  )
}
