import { describe, expect, it } from 'vitest'
import { createAccount } from './accounts'
import { setMonthlyBudget, getMonthlyBudget } from './budgets'
import {
  getBudgetStatus,
  getCategoryTotals,
  getDailyTotals,
  getMonthlyTrend,
  getMonthSummary,
} from './stats'
import { createTransaction, deleteTransaction } from './transactions'
import { defaults, useFreshDatabase } from './testUtils'
import { isDataError } from './errors'

describe('stats', () => {
  useFreshDatabase()

  async function fixture() {
    const d = await defaults()
    const bank = await createAccount({ name: '銀行', type: 'bank' })
    const exp = (date: string, amount: number, categoryId = d.food.id) =>
      createTransaction({
        type: 'expense',
        date,
        amount,
        accountId: d.cash.id,
        categoryId,
      })
    // 月界：11/30 與 1/1 不算 12 月
    await exp('2026-11-30', 999)
    await exp('2026-12-01', 100)
    await exp('2026-12-01', 50, d.transport.id)
    await exp('2026-12-31', 200)
    await exp('2027-01-01', 777)
    await createTransaction({
      type: 'income',
      date: '2026-12-05',
      amount: 1000,
      accountId: bank.id,
      categoryId: d.salary.id,
    })
    // 轉帳不算收支
    await createTransaction({
      type: 'transfer',
      date: '2026-12-10',
      amount: 5000,
      accountId: bank.id,
      toAccountId: d.cash.id,
    })
    // 軟刪除不算
    const removed = await exp('2026-12-15', 10000)
    await deleteTransaction(removed.id)
    // 非 TWD 不算
    await createTransaction({
      type: 'expense',
      date: '2026-12-16',
      amount: 300,
      accountId: d.cash.id,
      categoryId: d.food.id,
      currency: 'USD',
    })
    return d
  }

  it('月收支：跨月邊界、排除轉帳、軟刪除與其他幣別', async () => {
    await fixture()
    expect(await getMonthSummary('2026-12')).toEqual({
      month: '2026-12',
      income: 1000,
      expense: 350,
      net: 650,
      count: 4,
    })
    expect(await getMonthSummary('2026-10')).toEqual({
      month: '2026-10',
      income: 0,
      expense: 0,
      net: 0,
      count: 0,
    })
  })

  it('分類加總與每日小計', async () => {
    const { food, transport, salary } = await fixture()
    expect(await getCategoryTotals('2026-12', 'expense')).toEqual([
      { categoryId: food.id, total: 300, count: 2 },
      { categoryId: transport.id, total: 50, count: 1 },
    ])
    expect(await getCategoryTotals('2026-12', 'income')).toEqual([
      { categoryId: salary.id, total: 1000, count: 1 },
    ])
    expect(await getDailyTotals('2026-12')).toEqual([
      { date: '2026-12-31', income: 0, expense: 200 },
      { date: '2026-12-05', income: 1000, expense: 0 },
      { date: '2026-12-01', income: 0, expense: 150 },
    ])
  })

  it('近 6 個月跨年，沒資料補 0', async () => {
    await fixture()
    const trend = await getMonthlyTrend('2027-01')
    expect(trend.map((m) => m.month)).toEqual([
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
    ])
    expect(trend.slice(3)).toEqual([
      { month: '2026-11', income: 0, expense: 999 },
      { month: '2026-12', income: 1000, expense: 350 },
      { month: '2027-01', income: 0, expense: 777 },
    ])
    expect(await getMonthlyTrend('2027-01', 0)).toEqual([])
  })

  it('預算：沿用最近一次設定、可取消、超支為負數', async () => {
    await fixture()
    expect(await getBudgetStatus('2026-12')).toEqual({
      month: '2026-12',
      budget: null,
      spent: 350,
      remaining: null,
      ratio: null,
    })
    await setMonthlyBudget('2026-06', 300)
    expect(await getBudgetStatus('2026-12')).toMatchObject({
      budget: 300,
      remaining: -50,
    })
    expect((await getBudgetStatus('2026-12')).ratio).toBeCloseTo(350 / 300)
    await setMonthlyBudget('2026-12', 1000)
    await setMonthlyBudget('2026-12', 700)
    expect(await getBudgetStatus('2026-12')).toMatchObject({
      budget: 700,
      remaining: 350,
      ratio: 0.5,
    })
    expect((await getMonthlyBudget('2026-11'))?.amount).toBe(300)
    await setMonthlyBudget('2027-01', null)
    expect((await getBudgetStatus('2027-01')).budget).toBeNull()
    expect(await getMonthlyBudget('2026-01')).toBeUndefined()
    await setMonthlyBudget('2027-02', 0)
    expect((await getBudgetStatus('2027-02')).ratio).toBeNull()
    await expect(setMonthlyBudget('2027-13', 1)).rejects.toSatisfy((e) =>
      isDataError(e, 'INVALID_DATE'),
    )
    await expect(setMonthlyBudget('2027-01', -1)).rejects.toSatisfy((e) =>
      isDataError(e, 'INVALID_AMOUNT'),
    )
  })
})
