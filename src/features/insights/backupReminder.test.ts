import { describe, expect, it } from 'vitest'
import { backupReminderText } from './backupReminder'

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.UTC(2026, 11, 13, 12)

describe('backupReminderText', () => {
  it('從未備份時提醒', () => {
    expect(
      backupReminderText({ lastBackupAt: null, backupReminderDays: 7 }, NOW),
    ).toBe('你還沒有備份過資料')
  })

  it('未滿天數不提醒，滿 7 天提醒並顯示天數', () => {
    const settings = (days: number) => ({
      lastBackupAt: NOW - days * DAY,
      backupReminderDays: 7,
    })
    expect(backupReminderText(settings(6.9), NOW)).toBeNull()
    expect(backupReminderText(settings(7), NOW)).toBe('已經 7 天沒有備份')
    expect(backupReminderText(settings(30), NOW)).toBe('已經 30 天沒有備份')
  })

  it('天數設為 0 表示關閉提醒', () => {
    expect(
      backupReminderText({ lastBackupAt: null, backupReminderDays: 0 }, NOW),
    ).toBeNull()
  })
})
