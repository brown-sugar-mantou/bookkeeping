import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearAllData,
  exportBackup,
  getAccountBalances,
  getSettings,
  initDatabase,
  listTransactions,
  seedSampleData,
} from '../../data'
import type { BackupFile, Transaction } from '../../data'
import v1Backup from './__fixtures__/backup-v1.json'
import {
  backupToFile,
  readBackupFile,
  restoreWithSnapshot,
} from './backupActions'

/*
 * 完成標準 ①②：用真正的資料層（fake-indexeddb）跑備份 → 清空 → 還原。
 * 資料層實作（T2 第二個 PR）合併前，資料層函式會丟「尚未實作」，這組測試自動略過。
 */
const dataLayerReady = await initDatabase().then(
  () => true,
  (e: unknown) => !(e instanceof Error && e.message.includes('尚未實作')),
)

function byId<T extends { id: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => a.id.localeCompare(b.id))
}

function totals(transactions: Transaction[]) {
  const sum = { expense: 0, income: 0, transfer: 0, count: 0 }
  for (const t of transactions) {
    sum[t.type] += t.amount
    sum.count++
  }
  return sum
}

describe.skipIf(!dataLayerReady)('備份還原往返（真實資料層）', () => {
  beforeEach(async () => {
    await clearAllData()
    localStorage.clear()
  })

  it('備份後清空再還原，筆數與金額完全一致', async () => {
    await seedSampleData({ months: 3, seed: 7, today: '2026-12-13' })
    const before = await exportBackup()
    const beforeTx = await listTransactions({ includeDeleted: true })
    const beforeBalances = await getAccountBalances()
    expect(beforeTx.length).toBeGreaterThan(0)

    // 經過真正的檔案（JSON 文字）再讀回來
    const file = backupToFile(before)
    await clearAllData()
    expect(await listTransactions({ includeDeleted: true })).toHaveLength(0)

    const parsed = await readBackupFile(file)
    const { result } = await restoreWithSnapshot(parsed, 'replace')
    expect(result.transactions).toBe(before.transactions.length)

    const afterTx = await listTransactions({ includeDeleted: true })
    expect(afterTx).toHaveLength(beforeTx.length)
    expect(totals(afterTx)).toEqual(totals(beforeTx))
    expect(byId(afterTx)).toEqual(byId(beforeTx))
    expect(await getAccountBalances()).toEqual(beforeBalances)

    const after = await exportBackup()
    for (const table of [
      'accounts',
      'categories',
      'transactions',
      'budgets',
    ] as const) {
      expect(byId<{ id: string }>(after[table])).toEqual(
        byId<{ id: string }>(before[table]),
      )
    }
  })

  it('第 1 版備份檔可以還原到目前版本', async () => {
    const parsed = await readBackupFile(
      new Blob([JSON.stringify(v1Backup)], { type: 'application/json' }),
    )
    await restoreWithSnapshot(parsed, 'replace')

    const tx = await listTransactions()
    expect(tx.map((t) => t.note).sort()).toEqual(['', '牛肉麵', '領錢'])
    expect(await listTransactions({ includeDeleted: true })).toHaveLength(4)
    const balances = await getAccountBalances()
    // 現金 1000 − 150 + 3000；銀行 50000 + 42000 − 3000
    expect(Object.values(balances).sort((a, b) => a - b)).toEqual([3850, 89000])
    expect((await getSettings()).weekStartsOn).toBe(0)
  })

  it('合併時以 updatedAt 較新者為準', async () => {
    const v1 = v1Backup as BackupFile
    await restoreWithSnapshot(v1, 'replace')
    const edited: BackupFile = {
      ...v1,
      transactions: v1.transactions.map((t) =>
        t.note === '牛肉麵'
          ? { ...t, note: '牛肉麵（大）', updatedAt: t.updatedAt + 1 }
          : { ...t, note: '舊的', updatedAt: t.updatedAt - 1 },
      ),
    }
    await restoreWithSnapshot(edited, 'merge')
    const notes = (await listTransactions()).map((t) => t.note).sort()
    expect(notes).toEqual(['', '牛肉麵（大）', '領錢'])
  })
})

it('資料層尚未實作時略過往返測試（實作合併後自動啟用）', () => {
  expect(typeof dataLayerReady).toBe('boolean')
})
