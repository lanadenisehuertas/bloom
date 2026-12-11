import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import 'fake-indexeddb/auto'
import { MemoryRouter } from 'react-router-dom'
import { db } from '../db'
import { WelcomeSplash } from './WelcomeSplash'

function renderSplash() {
  return render(
    <MemoryRouter>
      <WelcomeSplash />
    </MemoryRouter>
  )
}

describe('WelcomeSplash', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    localStorage.clear()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-09-14T08:00:00')) // Monday morning, day 'A'
    await db.profile.put({
      id: 'default', heightCm: 165, weightKg: 70, age: 28, activityLevel: 'lightlyActive',
      goalWeightKg: 64, goalDate: '2026-12-31', equipment: [], injuryNotes: '', createdAt: '2026-09-01',
      motivationReason: 'Keep up with my kids at the park.',
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("opens on today's plan with her own reason and one button to start", async () => {
    renderSplash()
    const dialog = await screen.findByRole('dialog', { name: /today's plan/i })
    expect(dialog).toHaveTextContent(/good morning/i)
    expect(dialog).toHaveTextContent(/glutes & hips/i)
    expect(dialog).toHaveTextContent(/keep up with my kids/i)
    expect(screen.getByRole('button', { name: /let.s go/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /just 10 minutes/i })).toBeInTheDocument()
  })

  it('shows once a day: "Not now" dismisses it until tomorrow', async () => {
    const { unmount } = renderSplash()
    await userEvent.click(await screen.findByRole('button', { name: /not now/i }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    unmount()
    renderSplash()
    // Give the live queries a moment, then confirm it stays closed.
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('stays out of the way once today is already trained', async () => {
    await db.workoutLogs.add({ date: '2026-09-14', workoutDayId: 'A', exercises: [], completed: 'full' })
    renderSplash()
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
