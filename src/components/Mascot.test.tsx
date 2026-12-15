import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Mascot } from './Mascot'

describe('Mascot', () => {
  it('has an accessible name when titled', () => {
    render(<Mascot mood="ready" title="Posy" />)
    expect(screen.getByRole('img', { name: 'Posy' })).toBeInTheDocument()
  })
  it('is hidden without a title and exposes its state', () => {
    const { container } = render(<Mascot mood="calm" reaction="wave" />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('svg')).toHaveAttribute('data-mood', 'calm')
    expect(container.querySelector('svg')).toHaveAttribute('data-reaction', 'wave')
  })
  it('uses unique ids for each instance', () => {
    const { container } = render(<><Mascot mood="ready" /><Mascot mood="proud" /></>)
    const ids = [...container.querySelectorAll('[id]')].map((element) => element.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
