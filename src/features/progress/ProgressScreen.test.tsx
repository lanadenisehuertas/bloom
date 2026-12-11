import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach } from 'vitest'
import 'fake-indexeddb/auto'
import { db } from '../../db'
import { ProgressScreen } from './ProgressScreen'

describe('ProgressScreen', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    await db.dailyLogs.bulkPut([
      { date: '2026-09-08', weightKg: 80, waterCount: 0, mealsLogged: [] },
      { date: '2026-09-09', weightKg: 79.8, waterCount: 0, mealsLogged: [] },
      { date: '2026-09-10', weightKg: 80.2, waterCount: 0, mealsLogged: [] },
    ])
  })

  it('renders the 7-day rolling average weight as the primary number', async () => {
    render(<ProgressScreen />)
    expect(await screen.findByText(/7-day average/i)).toBeInTheDocument()
  })

  it('computes and displays the correct 7-day rolling average, not just a static label', async () => {
    render(<ProgressScreen />)
    // seeded weights (80, 79.8, 80.2), rolling average of all logged-so-far each day -> latest = (80+79.8+80.2)/3 = 80.0
    expect(await screen.findByText('80.0')).toBeInTheDocument()
  })

  it('invites a first weigh-in when there are none logged', async () => {
    await db.dailyLogs.clear()
    render(<ProgressScreen />)
    expect(await screen.findByText(/start your trend/i)).toBeInTheDocument()
  })

  it("saves today's weigh-in, which then feeds the trend", async () => {
    await db.dailyLogs.clear()
    render(<ProgressScreen />)
    await userEvent.type(await screen.findByLabelText(/today's weigh-in/i), '67.4')
    await userEvent.click(screen.getByRole('button', { name: /^save$/i }))
    expect(await screen.findByText('67.4')).toBeInTheDocument()
    const logs = await db.dailyLogs.toArray()
    expect(logs.map((l) => l.weightKg)).toContain(67.4)
  })

  it('rejects an impossible weigh-in with a message instead of saving it', async () => {
    await db.dailyLogs.clear()
    render(<ProgressScreen />)
    await userEvent.type(await screen.findByLabelText(/today's weigh-in/i), '6')
    await userEvent.click(screen.getByRole('button', { name: /^save$/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/between 30 and 250/i)
    expect(await db.dailyLogs.count()).toBe(0)
  })
})
