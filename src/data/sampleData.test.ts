import { describe, expect, it } from 'vitest'
import { listAccounts, getAccountBalances } from './accounts'
import { seedSampleData } from './sampleData'
import { getBudgetStatus, getMonthlyTrend, getMonthSummary } from './stats'
import { listTransactions } from './transactions'
import { useFreshDatabase } from './testUtils'

describe('seedSampleData', () => {
  useFreshDatabase()

  it('產生可重現的範例資料，含支出、收入、轉帳與預算', async () => {
    const count = await seedSampleData({
      months: 2,
      today: '2026-12-13',
      seed: 7,
    })
    const rows = await listTransactions()
    expect(rows).toHaveLength(count)
    expect(new Set(rows.map((t) => t.type))).toEqual(
      new Set(['expense', 'income', 'transfer']),
    )
    expect(
      rows.every((t) => t.date >= '2026-11-01' && t.date <= '2026-12-13'),
    ).toBe(true)
    expect(await listAccounts()).toHaveLength(4)
    expect((await getBudgetStatus('2026-12')).budget).toBe(30000)
    expect(Object.keys(await getAccountBalances())).toHaveLength(4)
  })

  it('10,000 筆資料下月統計 < 100 ms', async () => {
    const count = await seedSampleData({
      months: 12,
      perDay: 28,
      today: '2026-12-31',
    })
    expect(count).toBeGreaterThan(10000)
    // 先跑一次讓 fake-indexeddb 暖機
    await getMonthSummary('2026-06')
    const start = performance.now()
    await getMonthSummary('2026-12')
    const elapsed = performance.now() - start
    expect(elapsed).toBeLessThan(100)
    const trendStart = performance.now()
    await getMonthlyTrend('2026-12')
    // 6 個月約 5,000 筆，fake-indexeddb 比真的 IndexedDB 慢，放寬上限
    expect(performance.now() - trendStart).toBeLessThan(1000)
  }, 60_000)
})
