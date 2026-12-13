import {
  DataError,
  exportBackup,
  parseBackup,
  restoreBackup,
  updateSettings,
} from '../../data'
import type { BackupFile, RestoreMode, RestoreResult } from '../../data'
import { fileTimestamp } from './files'

export function backupToFile(backup: BackupFile, now = new Date()): File {
  return new File(
    [JSON.stringify(backup)],
    `bookkeeping-backup-${fileTimestamp(now)}.json`,
    { type: 'application/json' },
  )
}

/** 匯出目前全部資料成備份檔（尚未存檔，也不會更新上次備份時間） */
export async function createBackupFile(): Promise<File> {
  return backupToFile(await exportBackup())
}

/** 檔案成功存下後呼叫 */
export async function markBackedUp(at = Date.now()): Promise<void> {
  await updateSettings({ lastBackupAt: at })
}

/** 讀取使用者選的備份檔；不是 JSON 或格式不符丟 DataError */
export async function readBackupFile(file: Blob): Promise<BackupFile> {
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new DataError('INVALID_BACKUP', '不是有效的 JSON 檔')
  }
  return parseBackup(data)
}

// ---------- 還原前自動備份 ----------

const SNAPSHOT_KEY = 'bookkeeping:pre-restore-backup'

export interface PreRestoreSnapshot {
  savedAt: number
  file: File
}

function saveSnapshot(json: string, savedAt: number): void {
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ savedAt, json }))
  } catch {
    // 空間不足時略過；仍可在還原完成畫面直接存檔
  }
}

/** 最近一次還原前自動留下的資料；沒有則為 null */
export function loadPreRestoreSnapshot(): PreRestoreSnapshot | null {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY)
    if (!raw) return null
    const { savedAt, json } = JSON.parse(raw) as {
      savedAt: number
      json: string
    }
    return {
      savedAt,
      file: new File(
        [json],
        `bookkeeping-before-restore-${fileTimestamp(new Date(savedAt))}.json`,
        { type: 'application/json' },
      ),
    }
  } catch {
    return null
  }
}

export function clearPreRestoreSnapshot(): void {
  localStorage.removeItem(SNAPSHOT_KEY)
}

/**
 * 還原備份：先自動把目前資料留一份（存在這台裝置，並回傳檔案讓使用者另存），再還原。
 */
export async function restoreWithSnapshot(
  backup: BackupFile,
  mode: RestoreMode,
  now = Date.now(),
): Promise<{ result: RestoreResult; snapshot: PreRestoreSnapshot }> {
  const current = await exportBackup()
  const json = JSON.stringify(current)
  saveSnapshot(json, now)
  const result = await restoreBackup(backup, mode)
  return {
    result,
    snapshot: {
      savedAt: now,
      file: new File(
        [json],
        `bookkeeping-before-restore-${fileTimestamp(new Date(now))}.json`,
        { type: 'application/json' },
      ),
    },
  }
}
