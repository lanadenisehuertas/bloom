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
    const root = container.firstElementChild
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root).toHaveAttribute('data-mood', 'calm')
    expect(root).toHaveAttribute('data-reaction', 'wave')
  })
})
