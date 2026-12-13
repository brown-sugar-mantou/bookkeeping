import { notImplemented } from './notImplemented'
import type { BackupFile, RestoreMode, RestoreResult } from './types'

/** 匯出全部資料（含軟刪除與設定，不含 PIN）。不會更新 lastBackupAt，由呼叫端在存檔成功後更新 */
export async function exportBackup(): Promise<BackupFile> {
  notImplemented()
}

/**
 * 驗證並升級備份檔內容（舊版格式轉成目前版本）。
 * 格式錯誤丟 DataError('INVALID_BACKUP')；比目前新的版本丟 'UNSUPPORTED_BACKUP_VERSION'。
 */
export function parseBackup(data: unknown): BackupFile {
  notImplemented(data)
}

/**
 * 還原備份。replace：清空後寫入；merge：依 id 合併，updatedAt 較新者勝。
 * 在單一 IndexedDB 交易中完成，失敗時不會留下一半的資料。
 */
export async function restoreBackup(
  backup: BackupFile,
  mode: RestoreMode,
): Promise<RestoreResult> {
  notImplemented(backup, mode)
}
