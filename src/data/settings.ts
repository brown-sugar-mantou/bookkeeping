import { notImplemented } from './notImplemented'
import type { AppSettings } from './types'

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
  notImplemented()
}

/** 只更新傳入的欄位 */
export async function updateSettings(
  patch: Partial<AppSettings>,
): Promise<AppSettings> {
  notImplemented(patch)
}
