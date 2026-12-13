import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, getSettings, updateSettings } from './settings'
import { useFreshDatabase } from './testUtils'

describe('settings', () => {
  useFreshDatabase()

  it('預設值與部分更新', async () => {
    expect(await getSettings()).toEqual(DEFAULT_SETTINGS)
    const next = await updateSettings({ weekStartsOn: 0, lastBackupAt: 123 })
    expect(next).toMatchObject({
      weekStartsOn: 0,
      lastBackupAt: 123,
      backupReminderDays: 7,
    })
    await updateSettings({ lastBackupAt: null })
    expect((await getSettings()).lastBackupAt).toBeNull()
  })
})
