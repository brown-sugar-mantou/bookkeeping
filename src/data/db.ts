import { Dexie, type EntityTable } from 'dexie'
import type {
  Account,
  Budget,
  Category,
  SettingRow,
  Transaction,
} from './types'

export const DB_NAME = 'bookkeeping'
/** 目前 schema 版本；備份檔 version 與此相同 */
export const DB_VERSION = 1

export type BookkeepingDB = Dexie & {
  accounts: EntityTable<Account, 'id'>
  categories: EntityTable<Category, 'id'>
  transactions: EntityTable<Transaction, 'id'>
  budgets: EntityTable<Budget, 'id'>
  settings: EntityTable<SettingRow, 'key'>
}

/** 只在 src/data 內部使用；畫面不要直接 import */
export const db = new Dexie(DB_NAME) as BookkeepingDB

// 結構變更一律新增 version(n) 並寫 upgrade()，不要改舊版本的定義
db.version(1).stores({
  accounts: 'id, order',
  categories: 'id, kind, order',
  transactions: 'id, date, accountId, toAccountId, categoryId, updatedAt',
  budgets: 'id, effectiveFrom',
  settings: 'key',
})

export const allTables = () => [
  db.accounts,
  db.categories,
  db.transactions,
  db.budgets,
  db.settings,
]

export function newId(): string {
  // crypto.randomUUID 只在安全環境（https）可用；本機以 IP 開啟時退回自行產生
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`
}

/** 單調遞增的時間戳，避免同一毫秒內兩次寫入 updatedAt 相同 */
let lastNow = 0
export function now(): number {
  const t = Date.now()
  lastNow = t > lastNow ? t : lastNow + 1
  return lastNow
}

export function isLive<T extends { deletedAt: number | null }>(
  row: T,
): boolean {
  return row.deletedAt === null
}
