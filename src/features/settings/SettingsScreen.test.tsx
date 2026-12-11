import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import 'fake-indexeddb/auto'
import { db } from '../../db'
import { SettingsScreen } from './SettingsScreen'
import { addDaysLocal, todayLocalDate } from '../../lib/localDate'

describe('SettingsScreen', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    await db.profile.put({
      id: 'default', heightCm: 175, weightKg: 80, age: 21, activityLevel: 'lightlyActive',
      goalWeightKg: 74, goalDate: addDaysLocal(todayLocalDate(), 120), equipment: [], injuryNotes: '', createdAt: '2026-09-14',
    })
  })

  it('triggers a JSON download when "Export my data" is clicked', async () => {
    const createObjectURL = vi.fn(() => 'blob:mock')
    // @ts-expect-error jsdom doesn't implement this
    global.URL.createObjectURL = createObjectURL
    render(<SettingsScreen />)
    await userEvent.click(screen.getByRole('button', { name: /export my data/i }))
    expect(createObjectURL).toHaveBeenCalled()
  })

  it('shows Realistic Goal guidance instead of silently saving when an edited goal pace is unsafe', async () => {
    render(<SettingsScreen />)
    await userEvent.click(await screen.findByRole('button', { name: /edit profile/i }))

    const goalWeightInput = screen.getByLabelText(/goal weight/i)
    await userEvent.clear(goalWeightInput)
    await userEvent.type(goalWeightInput, '60')

    const goalDateInput = screen.getByLabelText(/goal date/i)
    await userEvent.clear(goalDateInput)
    // One week out: losing 20kg in a week is nowhere near a safe pace.
    const oneWeekOut = addDaysLocal(todayLocalDate(), 7)
    await userEvent.type(goalDateInput, oneWeekOut)

    await userEvent.click(screen.getByRole('button', { name: /save changes/i }))

    expect(await screen.findByText(/realistic pace/i)).toBeInTheDocument()

    // The unsafe goal must not have been persisted yet — only accepting the
    // checkpoint (or explicitly overriding) should write it.
    const stored = await db.profile.get('default')
    expect(stored?.goalWeightKg).toBe(74)

    await userEvent.click(screen.getByRole('button', { name: /use this plan/i }))

    // Accepting keeps 60kg as the goal at the safe date, and makes the checkpoint
    // the target for the date she picked.
    const updated = await db.profile.get('default')
    expect(updated?.goalWeightKg).toBe(60)
    expect(updated?.checkpointDate).toBe(oneWeekOut)
    expect(updated?.checkpointWeightKg).toBeGreaterThan(60)
    expect((updated?.goalDate ?? '') > oneWeekOut).toBe(true)
  })

  it('shows the live calorie/protein target derived from the profile, with no manual recalculation', async () => {
    render(<SettingsScreen />)
    // weightKg 80, heightCm 175, age 21, lightlyActive -> BMR 1627.75, TDEE 2278.85,
    // calorie target round(2278.85 - 350) = 1929, protein round(80 * 1.6) = 128.
    expect(await screen.findByText('1929')).toBeInTheDocument()
    expect(screen.getByText('128g')).toBeInTheDocument()
  })

  it('follows the 7-day average weight once weigh-ins exist', async () => {
    await db.dailyLogs.bulkPut([
      { date: '2026-09-08', weightKg: 70, waterCount: 0, mealsLogged: [] },
      { date: '2026-09-09', weightKg: 70, waterCount: 0, mealsLogged: [] },
    ])
    render(<SettingsScreen />)
    // 70kg: BMR 1527.75, TDEE 2138.85 -> 1789 kcal, protein 112g.
    expect(await screen.findByText('1789')).toBeInTheDocument()
    expect(screen.getByText(/based on your 7-day average of 70\.0 kg/i)).toBeInTheDocument()
  })

  it('blocks saving a profile with an impossible value and says how to fix it', async () => {
    render(<SettingsScreen />)
    await userEvent.click(await screen.findByRole('button', { name: /edit profile/i }))
    const height = screen.getByLabelText(/height/i)
    await userEvent.clear(height)
    await userEvent.type(height, '17')
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }))
    expect(await screen.findByText(/between 120 and 220/i)).toBeInTheDocument()
    expect((await db.profile.get('default'))?.heightCm).toBe(175)
  })
})
