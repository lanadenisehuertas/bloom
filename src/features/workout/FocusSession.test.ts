import { describe, it, expect } from 'vitest'
import { timedSeconds } from './FocusSession'

describe('timedSeconds', () => {
  it('reads seconds and minutes out of the program rep strings', () => {
    expect(timedSeconds('20-30s')).toBe(30)
    expect(timedSeconds('15 pulses + 20s hold')).toBe(20)
    expect(timedSeconds('10 min flow')).toBe(600)
    expect(timedSeconds('10-12 min, 40s on/20s off')).toBe(600)
  })

  it('returns null for rep-counted moves', () => {
    expect(timedSeconds('12-15')).toBeNull()
    expect(timedSeconds('10/side')).toBeNull()
    expect(timedSeconds('max clean reps')).toBeNull()
    expect(timedSeconds('10 steps each direction')).toBeNull()
  })
})
