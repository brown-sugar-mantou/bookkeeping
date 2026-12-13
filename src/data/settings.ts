import { db, now } from './db'
import type { AppSettings, SettingRow } from './types'

export const DEFAULT_SETTINGS: AppSettings = {
  weekStartsOn: 1,
  baseCurrency: 'TWD',
  lastBackupAt: null,
  backupReminderDays: 7,
  pinHash: null,
  pinSalt: null,
  storagePersisted: null,
}

/** 讀取全部設定，未設定的欄位回傳預設值 */
export async function getSettings(): Promise<AppSettings> {
  const rows = await db.settings.toArray()
  const settings: Record<string, unknown> = { ...DEFAULT_SETTINGS }
  for (const row of rows) {
    if (row.key in DEFAULT_SETTINGS) settings[row.key] = row.value
  }
  return settings as unknown as AppSettings
}

/** 只更新傳入的欄位 */
export async function updateSettings(
  patch: Partial<AppSettings>,
): Promise<AppSettings> {
  const t = now()
  const rows: SettingRow[] = Object.entries(patch)
    .filter(([key, value]) => key in DEFAULT_SETTINGS && value !== undefined)
    .map(([key, value]) => ({
      key: key as keyof AppSettings,
      value,
      updatedAt: t,
    }))
  await db.settings.bulkPut(rows)
  return getSettings()
}
