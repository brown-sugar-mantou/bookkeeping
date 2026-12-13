import { BUILTIN_CATEGORIES, DEFAULT_ACCOUNT_NAME } from './builtinCategories'
import { allTables, db, newId, now } from './db'
import type { Account, Category } from './types'

/**
 * 開啟資料庫；第一次開啟時建立「現金」帳戶與內建分類。
 * 可重複呼叫，只會建立一次。app 啟動時呼叫一次即可。
 */
export async function initDatabase(): Promise<void> {
  await db.open()
  await db.transaction('rw', db.accounts, db.categories, async () => {
    const t = now()
    if ((await db.accounts.count()) === 0) {
      const cash: Account = {
        id: newId(),
        createdAt: t,
        updatedAt: t,
        deletedAt: null,
        name: DEFAULT_ACCOUNT_NAME,
        type: 'cash',
        currency: 'TWD',
        initialBalance: 0,
        icon: null,
        color: null,
        order: 0,
        archived: false,
      }
      await db.accounts.add(cash)
    }
    if ((await db.categories.count()) === 0) {
      const counters = { expense: 0, income: 0 }
      const rows: Category[] = BUILTIN_CATEGORIES.map((c) => ({
        id: newId(),
        createdAt: t,
        updatedAt: t,
        deletedAt: null,
        name: c.name,
        kind: c.kind,
        icon: c.icon,
        color: c.color,
        order: counters[c.kind]++,
        archived: false,
        builtinKey: c.key,
      }))
      await db.categories.bulkAdd(rows)
    }
  })
}

/** 清空所有資料表（還原「取代全部」與測試用）；不會重新建立預設資料 */
export async function clearAllData(): Promise<void> {
  await db.transaction('rw', allTables(), async () => {
    await Promise.all(allTables().map((table) => table.clear()))
  })
}
