import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { Card } from './Card'

describe('Card', () => {
  it('renders a flat, rounded white block with a hairline edge by default', () => {
    render(<Card>content</Card>)
    const el = screen.getByText('content').parentElement
    expect(el).toHaveClass('rounded-block', 'bg-white', 'text-ink-900', 'border-cream-edge')
  })

  it('applies the correct foreground colour for a dark tone', () => {
    render(<Card tone="forest">dark block</Card>)
    const el = screen.getByText('dark block').parentElement
    expect(el).toHaveClass('bg-forest', 'text-white')
  })

  it('applies the correct foreground colour for a light tone, with no edge', () => {
    render(<Card tone="sun">light block</Card>)
    const el = screen.getByText('light block').parentElement
    expect(el).toHaveClass('bg-sun', 'text-ink-900')
    expect(el).not.toHaveClass('border-cream-edge')
  })
})
