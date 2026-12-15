import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Posy } from './Posy'
import { posyReact } from './posyEvents'

const reactionOf = (root: HTMLElement) => root.querySelector('svg')?.getAttribute('data-reaction')

describe('Posy', () => {
  it('giggles when tapped', async () => {
    const { container } = render(<Posy mood="ready" tappable />)
    await userEvent.click(screen.getByRole('button', { name: /say hi to posy/i }))
    await expect.poll(() => reactionOf(container)).toBe('giggle')
  })

  it('reacts to app events, then settles back', async () => {
    const { container } = render(<Posy mood="ready" />)
    act(() => posyReact('sip'))
    await expect.poll(() => reactionOf(container)).toBe('sip')
    await expect.poll(() => reactionOf(container) ?? 'none', { timeout: 2500 }).toBe('none')
  })

  it('stays out of the accessibility tree when she is only decoration', () => {
    render(<Posy mood="ready" />)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
