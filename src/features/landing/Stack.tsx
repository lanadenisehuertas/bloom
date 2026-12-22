import { ReactNode } from 'react'

/** Holds every version of a changing block in one grid cell and crossfades to the
 *  active one. The cell is as tall as the tallest version, so nothing below moves. */
export function Stack({ active, items, className = '' }: { active: string; items: [string, ReactNode][]; className?: string }) {
  return (
    <div className={`landing-stack ${className}`}>
      {items.map(([key, node]) => (
        <div key={key} data-active={key === active} aria-hidden={key !== active || undefined}>
          {node}
        </div>
      ))}
    </div>
  )
}
