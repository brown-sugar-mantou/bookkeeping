import { describe, expect, it } from 'vitest'
import { createAccount, getAccountBalances, listAccounts } from './accounts'
import { exportBackup, parseBackup, restoreBackup } from './backup'
import { listCategories } from './categories'
import { db } from './db'
import { isDataError } from './errors'
import { seedSampleData } from './sampleData'
import { getSettings, updateSettings } from './settings'
import { clearAllData } from './setup'
import { getMonthSummary } from './stats'
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
} from './transactions'
import { BACKUP_FORMAT } from './types'
import { defaults, useFreshDatabase } from './testUtils'

describe('backup', () => {
  useFreshDatabase()

  it('備份 → 清空 → 還原，筆數、金額、軟刪除與設定一致；PIN 不外流', async () => {
    await seedSampleData({ months: 3, today: '2026-12-13' })
    const all = await listTransactions({ includeDeleted: true })
    await deleteTransaction(all[0].id)
    await updateSettings({ weekStartsOn: 0, pinHash: 'secret', pinSalt: 's' })
    const before = {
      balances: await getAccountBalances(),
      summary: await getMonthSummary('2026-11'),
      count: (await listTransactions()).length,
    }
    const backup = await exportBackup()
    expect(backup.format).toBe(BACKUP_FORMAT)
    expect(backup.version).toBe(1)
    expect(backup.settings).not.toHaveProperty('pinHash')
    expect(backup.transactions).toHaveLength(all.length)

    const json = JSON.stringify(backup)
    await clearAllData()
    await updateSettings({ pinHash: 'other', pinSalt: 'x' })
    const result = await restoreBackup(parseBackup(json), 'replace')
    expect(result.transactions).toBe(all.length)
    expect(await getAccountBalances()).toEqual(before.balances)
    expect(await getMonthSummary('2026-11')).toEqual(before.summary)
    expect(await listTransactions()).toHaveLength(before.count)
    const settings = await getSettings()
    expect(settings.weekStartsOn).toBe(0)
    expect(settings.pinHash).toBe('other')
  })

  it('合併：依 id 合併、updatedAt 較新者勝，保留本機新增的資料', async () => {
    const { cash, food } = await defaults()
    const tx = await createTransaction({
      type: 'expense',
      date: '2026-12-01',
      amount: 100,
      accountId: cash.id,
      categoryId: food.id,
    })
    const backup = await exportBackup()
    // 備份之後本機又改了一筆、新增一個帳戶
    await db.transactions.update(tx.id, {
      amount: 200,
      updatedAt: Date.now() + 1000,
    })
    await createAccount({ name: '本機新帳戶', type: 'bank' })
    // 備份檔裡另有一筆較新的分類名稱
    const renamed = backup.categories.map((c) =>
      c.id === food.id
        ? { ...c, name: '吃飯', updatedAt: Date.now() + 5000 }
        : c,
    )
    const result = await restoreBackup(
      { ...backup, categories: renamed },
      'merge',
    )
    expect(result).toEqual({
      accounts: 0,
      categories: 1,
      transactions: 0,
      budgets: 0,
    })
    expect((await db.transactions.get(tx.id))?.amount).toBe(200)
    expect((await listAccounts()).map((a) => a.name)).toContain('本機新帳戶')
    expect((await listCategories()).find((c) => c.id === food.id)?.name).toBe(
      '吃飯',
    )
  })

  it('拒絕無效或較新的備份檔', () => {
    const invalid = (data: unknown) => () => parseBackup(data)
    expect(invalid('not json')).toThrow(
      expect.objectContaining({ code: 'INVALID_BACKUP' }),
    )
    expect(invalid({ format: 'x' })).toThrow(/格式標記/)
    expect(invalid({ format: BACKUP_FORMAT })).toThrow(/版本/)
    expect(
      invalid({
        format: BACKUP_FORMAT,
        version: 1,
        accounts: [{}],
        categories: [],
        transactions: [],
        budgets: [],
      }),
    ).toThrow(/accounts/)
    try {
      parseBackup({ format: BACKUP_FORMAT, version: 99 })
    } catch (e) {
      expect(isDataError(e, 'UNSUPPORTED_BACKUP_VERSION')).toBe(true)
    }
    const ok = parseBackup({
      format: BACKUP_FORMAT,
      version: 1,
      accounts: [],
      categories: [],
      transactions: [],
      budgets: [],
    })
    expect(ok.settings).toEqual({})
  })
})
