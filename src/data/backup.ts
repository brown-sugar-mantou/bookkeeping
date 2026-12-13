import type { EntityTable, IDType, InsertType } from 'dexie'
import { allTables, db, DB_VERSION } from './db'
import { DataError } from './errors'
import { DEFAULT_SETTINGS, getSettings } from './settings'
import {
  BACKUP_FORMAT,
  type AppSettings,
  type BackupFile,
  type RestoreMode,
  type RestoreResult,
  type SettingRow,
  type Syncable,
} from './types'

/** 不放進備份、也不會被還原覆蓋的設定（PIN 與這支手機的儲存狀態） */
const LOCAL_ONLY_SETTINGS: ReadonlyArray<keyof AppSettings> = [
  'pinHash',
  'pinSalt',
  'storagePersisted',
]

/**
 * 舊版備份檔升級：key 為來源版本，函式把它轉成下一版。
 * 新增 Dexie version(n) 時，在這裡補上 n-1 → n 的轉換。
 */
const BACKUP_MIGRATIONS: Record<number, (data: BackupFile) => BackupFile> = {}

/** 匯出全部資料（含軟刪除與設定，不含 PIN）。不會更新 lastBackupAt，由呼叫端在存檔成功後更新 */
export async function exportBackup(): Promise<BackupFile> {
  return db.transaction('r', allTables(), async () => {
    const [accounts, categories, transactions, budgets, settings] =
      await Promise.all([
        db.accounts.toArray(),
        db.categories.toArray(),
        db.transactions.toArray(),
        db.budgets.toArray(),
        getSettings(),
      ])
    const portable: Partial<AppSettings> = { ...settings }
    for (const key of LOCAL_ONLY_SETTINGS) delete portable[key]
    return {
      format: BACKUP_FORMAT,
      version: DB_VERSION,
      exportedAt: Date.now(),
      appVersion: __APP_VERSION__,
      accounts,
      categories,
      transactions,
      budgets,
      settings: portable,
    }
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isSyncableArray(value: unknown): value is Syncable[] {
  return (
    Array.isArray(value) &&
    value.every(
      (row) =>
        isRecord(row) &&
        typeof row.id === 'string' &&
        typeof row.updatedAt === 'number',
    )
  )
}

/**
 * 驗證並升級備份檔內容（舊版格式轉成目前版本）。
 * 格式錯誤丟 DataError('INVALID_BACKUP')；比目前新的版本丟 'UNSUPPORTED_BACKUP_VERSION'。
 */
export function parseBackup(data: unknown): BackupFile {
  const invalid = (why: string) =>
    new DataError('INVALID_BACKUP', `不是有效的備份檔：${why}`)
  const parsed: unknown = typeof data === 'string' ? safeJson(data) : data
  if (!isRecord(parsed) || parsed.format !== BACKUP_FORMAT) {
    throw invalid('格式標記不符')
  }
  const version = parsed.version
  if (
    typeof version !== 'number' ||
    !Number.isInteger(version) ||
    version < 1
  ) {
    throw invalid('缺少版本號')
  }
  if (version > DB_VERSION) {
    throw new DataError(
      'UNSUPPORTED_BACKUP_VERSION',
      '這個備份檔來自較新版本的 app，請先更新 app 再還原',
    )
  }
  for (const key of ['accounts', 'categories', 'transactions', 'budgets']) {
    if (!isSyncableArray(parsed[key])) throw invalid(`${key} 內容錯誤`)
  }
  let backup = {
    ...parsed,
    settings: isRecord(parsed.settings) ? parsed.settings : {},
  } as unknown as BackupFile
  for (let v = version; v < DB_VERSION; v++) {
    const migrate = BACKUP_MIGRATIONS[v]
    if (migrate) backup = migrate(backup)
    backup = { ...backup, version: v + 1 }
  }
  return backup
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new DataError('INVALID_BACKUP', '不是有效的備份檔：無法讀取 JSON')
  }
}

/**
 * 還原備份。replace：清空後寫入；merge：依 id 合併，updatedAt 較新者勝。
 * 在單一 IndexedDB 交易中完成，失敗時不會留下一半的資料。
 * 設定只在 replace 時還原；PIN 與儲存狀態一律保留這支手機目前的值。
 */
export async function restoreBackup(
  backup: BackupFile,
  mode: RestoreMode,
): Promise<RestoreResult> {
  const checked = parseBackup(backup)
  return db.transaction('rw', allTables(), async () => {
    if (mode === 'replace') {
      await Promise.all(
        [db.accounts, db.categories, db.transactions, db.budgets].map((t) =>
          t.clear(),
        ),
      )
      await db.accounts.bulkPut(checked.accounts)
      await db.categories.bulkPut(checked.categories)
      await db.transactions.bulkPut(checked.transactions)
      await db.budgets.bulkPut(checked.budgets)

      const t = Date.now()
      const keep = new Set<string>(LOCAL_ONLY_SETTINGS)
      await db.settings.filter((row) => !keep.has(row.key)).delete()
      const rows: SettingRow[] = Object.entries(checked.settings)
        .filter(([key]) => key in DEFAULT_SETTINGS && !keep.has(key))
        .map(([key, value]) => ({
          key: key as keyof AppSettings,
          value,
          updatedAt: t,
        }))
      await db.settings.bulkPut(rows)
      return {
        accounts: checked.accounts.length,
        categories: checked.categories.length,
        transactions: checked.transactions.length,
        budgets: checked.budgets.length,
      }
    }

    const mergeInto = async <T extends Syncable>(
      table: EntityTable<T, 'id'>,
      rows: T[],
    ): Promise<number> => {
      const existing = await table.bulkGet(
        rows.map((r) => r.id) as IDType<T, 'id'>[],
      )
      const newer = rows.filter((row, i) => {
        const current = existing[i]
        return !current || row.updatedAt > current.updatedAt
      })
      await table.bulkPut(newer as InsertType<T, 'id'>[])
      return newer.length
    }
    return {
      accounts: await mergeInto(db.accounts, checked.accounts),
      categories: await mergeInto(db.categories, checked.categories),
      transactions: await mergeInto(db.transactions, checked.transactions),
      budgets: await mergeInto(db.budgets, checked.budgets),
    }
  })
}
