import type { AppSettings } from '../../data'

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * 首頁備份提醒：從未備份，或距上次備份超過 backupReminderDays 天時回傳提醒文字；
 * 否則回傳 null。backupReminderDays ≤ 0 表示關閉提醒。
 */
export function backupReminderText(
  settings: Pick<AppSettings, 'lastBackupAt' | 'backupReminderDays'>,
  now: number = Date.now(),
): string | null {
  const days = settings.backupReminderDays
  if (!(days > 0)) return null
  if (settings.lastBackupAt == null) return '你還沒有備份過資料'
  const elapsed = Math.floor((now - settings.lastBackupAt) / DAY_MS)
  if (elapsed < days) return null
  return `已經 ${elapsed} 天沒有備份`
}
