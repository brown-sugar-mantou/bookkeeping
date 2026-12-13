import { notImplemented } from './notImplemented'
import type { ListAccountsOptions } from './accounts'
import type { ListCategoriesOptions } from './categories'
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
  notImplemented(options)
}

export function useAccount(id: Id | undefined): Account | undefined {
  notImplemented(id)
}

export function useAccountBalances(): Record<Id, MinorUnits> | undefined {
  notImplemented()
}

export function useCategories(
  options: ListCategoriesOptions = {},
): Category[] | undefined {
  notImplemented(options)
}

/** 所有分類（含封存）依 id 對照，供列表顯示舊交易的分類 */
export function useCategoryMap(): Map<Id, Category> | undefined {
  notImplemented()
}

export function useTransactions(
  filter: TransactionFilter = {},
): Transaction[] | undefined {
  notImplemented(filter)
}

/** 找不到時回傳 null；載入中為 undefined */
export function useTransaction(
  id: Id | undefined,
): Transaction | null | undefined {
  notImplemented(id)
}

export function useMonthSummary(month: MonthString): MonthSummary | undefined {
  notImplemented(month)
}

export function useCategoryTotals(
  month: MonthString,
  kind: CategoryKind,
): CategoryTotal[] | undefined {
  notImplemented(month, kind)
}

export function useDailyTotals(month: MonthString): DailyTotal[] | undefined {
  notImplemented(month)
}

export function useMonthlyTrend(
  endMonth: MonthString,
  count = 6,
): MonthlyTotal[] | undefined {
  notImplemented(endMonth, count)
}

export function useBudgetStatus(month: MonthString): BudgetStatus | undefined {
  notImplemented(month)
}

export function useSettings(): AppSettings | undefined {
  notImplemented()
}
