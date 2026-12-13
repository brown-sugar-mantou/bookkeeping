import { BACKUP_FORMAT, DEFAULT_SETTINGS } from '../../data'
import type { AppSettings, BackupFile } from '../../data'

/** 測試用：可修改的假設定 */
export function makeSettings(patch: Partial<AppSettings> = {}): AppSettings {
  return { ...DEFAULT_SETTINGS, ...patch }
}

export function makeBackup(patch: Partial<BackupFile> = {}): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: new Date(2026, 11, 1, 8, 30).getTime(),
    appVersion: '0.1.0',
    accounts: [],
    categories: [],
    transactions: [],
    budgets: [],
    settings: {},
    ...patch,
  }
}
