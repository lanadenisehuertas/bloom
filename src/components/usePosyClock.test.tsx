import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { usePosyClock } from './usePosyClock'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('usePosyClock', () => {
  it('moves only while the timer runs, and keeps its place when paused', async () => {
    const { result, rerender } = renderHook(({ running }) => usePosyClock('plank', 100_000, running, true), {
      initialProps: { running: false },
    })
    await wait(120)
    expect(result.current).toBe(0)

    rerender({ running: true })
    await expect.poll(() => result.current).toBeGreaterThan(0)

    rerender({ running: false })
    const paused = result.current
    await wait(120)
    expect(result.current).toBe(paused)
  })
})
