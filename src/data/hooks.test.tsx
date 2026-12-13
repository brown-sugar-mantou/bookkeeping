import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  useAccount,
  useAccountBalances,
  useAccounts,
  useBudgetStatus,
  useCategories,
  useCategoryMap,
  useCategoryTotals,
  useDailyTotals,
  useMonthlyTrend,
  useMonthSummary,
  useSettings,
  useTransaction,
  useTransactions,
} from './hooks'
import { createTransaction } from './transactions'
import { defaults, useFreshDatabase } from './testUtils'

describe('hooks', () => {
  useFreshDatabase()

  it('資料變動時自動更新', async () => {
    const { cash, food } = await defaults()
    const { result } = renderHook(() => ({
      list: useTransactions({ month: '2026-12' }),
      summary: useMonthSummary('2026-12'),
      balances: useAccountBalances(),
    }))
    await waitFor(() => expect(result.current.list).toEqual([]))
    await act(async () => {
      await createTransaction({
        type: 'expense',
        date: '2026-12-13',
        amount: 120,
        accountId: cash.id,
        categoryId: food.id,
      })
    })
    await waitFor(() => expect(result.current.list).toHaveLength(1))
    await waitFor(() => expect(result.current.summary?.expense).toBe(120))
    await waitFor(() => expect(result.current.balances?.[cash.id]).toBe(-120))
  })

  it('其他 hooks 回傳對應資料', async () => {
    const { cash, food } = await defaults()
    const tx = await createTransaction({
      type: 'expense',
      date: '2026-12-13',
      amount: 50,
      accountId: cash.id,
      categoryId: food.id,
    })
    const { result } = renderHook(() => ({
      accounts: useAccounts(),
      account: useAccount(cash.id),
      noAccount: useAccount(undefined),
      categories: useCategories({ kind: 'income' }),
      map: useCategoryMap(),
      tx: useTransaction(tx.id),
      missing: useTransaction('nope'),
      totals: useCategoryTotals('2026-12', 'expense'),
      daily: useDailyTotals('2026-12'),
      trend: useMonthlyTrend('2026-12', 3),
      budget: useBudgetStatus('2026-12'),
      settings: useSettings(),
    }))
    await waitFor(() => {
      const r = result.current
      expect(r.accounts).toHaveLength(1)
      expect(r.account?.id).toBe(cash.id)
      expect(r.categories).toHaveLength(5)
      expect(r.map?.get(food.id)?.name).toBe('餐飲')
      expect(r.tx?.id).toBe(tx.id)
      expect(r.missing).toBeNull()
      expect(r.totals).toEqual([{ categoryId: food.id, total: 50, count: 1 }])
      expect(r.daily).toHaveLength(1)
      expect(r.trend).toHaveLength(3)
      expect(r.budget?.spent).toBe(50)
      expect(r.settings?.baseCurrency).toBe('TWD')
    })
    expect(result.current.noAccount).toBeUndefined()
  })
})
