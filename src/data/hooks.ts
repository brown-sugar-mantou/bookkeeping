import { useLiveQuery } from 'dexie-react-hooks'
import {
  getAccount,
  getAccountBalances,
  listAccounts,
  type ListAccountsOptions,
} from './accounts'
import { listCategories, type ListCategoriesOptions } from './categories'
import { getSettings } from './settings'
import {
  getBudgetStatus,
  getCategoryTotals,
  getDailyTotals,
  getMonthlyTrend,
  getMonthSummary,
} from './stats'
import { getTransaction, listTransactions } from './transactions'
import type {
  Account,
  AppSettings,
  BudgetStatus,
  Category,
  CategoryKind,
  CategoryTotal,
  DailyTotal,
  Id,
  MinorUnits,
  MonthlyTotal,
  MonthString,
  MonthSummary,
  Transaction,
  TransactionFilter,
} from './types'

/*
 * React hooks：包裝 dexie-react-hooks 的 useLiveQuery，資料變動時畫面自動更新。
 * 載入中回傳 undefined。filter 等物件參數以內容比較，不必 useMemo。
 */

export function useAccounts(
  options: ListAccountsOptions = {},
): Account[] | undefined {
  const key = JSON.stringify(options)
  return useLiveQuery(() => listAccounts(JSON.parse(key)), [key])
}

export function useAccount(id: Id | undefined): Account | undefined {
  return useLiveQuery(
    async () => (id === undefined ? undefined : getAccount(id)),
    [id],
  )
}

export function useAccountBalances(): Record<Id, MinorUnits> | undefined {
  return useLiveQuery(() => getAccountBalances(), [])
}

export function useCategories(
  options: ListCategoriesOptions = {},
): Category[] | undefined {
  const key = JSON.stringify(options)
  return useLiveQuery(() => listCategories(JSON.parse(key)), [key])
}

/** 所有分類（含封存）依 id 對照，供列表顯示舊交易的分類 */
export function useCategoryMap(): Map<Id, Category> | undefined {
  return useLiveQuery(async () => {
    const rows = await listCategories({ includeArchived: true })
    return new Map(rows.map((c) => [c.id, c]))
  }, [])
}

export function useTransactions(
  filter: TransactionFilter = {},
): Transaction[] | undefined {
  const key = JSON.stringify(filter)
  return useLiveQuery(() => listTransactions(JSON.parse(key)), [key])
}

/** 找不到時回傳 null；載入中為 undefined */
export function useTransaction(
  id: Id | undefined,
): Transaction | null | undefined {
  return useLiveQuery(
    async () =>
      id === undefined ? null : ((await getTransaction(id)) ?? null),
    [id],
  )
}

export function useMonthSummary(month: MonthString): MonthSummary | undefined {
  return useLiveQuery(() => getMonthSummary(month), [month])
}

export function useCategoryTotals(
  month: MonthString,
  kind: CategoryKind,
): CategoryTotal[] | undefined {
  return useLiveQuery(() => getCategoryTotals(month, kind), [month, kind])
}

export function useDailyTotals(month: MonthString): DailyTotal[] | undefined {
  return useLiveQuery(() => getDailyTotals(month), [month])
}

export function useMonthlyTrend(
  endMonth: MonthString,
  count = 6,
): MonthlyTotal[] | undefined {
  return useLiveQuery(() => getMonthlyTrend(endMonth, count), [endMonth, count])
}

export function useBudgetStatus(month: MonthString): BudgetStatus | undefined {
  return useLiveQuery(() => getBudgetStatus(month), [month])
}

export function useSettings(): AppSettings | undefined {
  return useLiveQuery(() => getSettings(), [])
}
