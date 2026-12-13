import { notImplemented } from './notImplemented'
import type {
  BudgetStatus,
  CategoryKind,
  CategoryTotal,
  DailyTotal,
  MonthlyTotal,
  MonthString,
  MonthSummary,
} from './types'

/*
 * 統計規則：
 * - 不含軟刪除的交易；轉帳不算收入也不算支出。
 * - 只統計 baseCurrency（MVP 為 TWD）的交易。
 * - 已封存的帳戶與分類照常計入。
 */

/** 當月收入、支出、結餘 */
export async function getMonthSummary(
  month: MonthString,
): Promise<MonthSummary> {
  notImplemented(month)
}

/** 當月各分類加總，依 total 大到小；沒有交易的分類不列出 */
export async function getCategoryTotals(
  month: MonthString,
  kind: CategoryKind,
): Promise<CategoryTotal[]> {
  notImplemented(month, kind)
}

/** 當月每日收支，依日期新到舊；只列出有交易的日子 */
export async function getDailyTotals(
  month: MonthString,
): Promise<DailyTotal[]> {
  notImplemented(month)
}

/** 截至 endMonth（含）往前 count 個月的收支，依月份舊到新；沒資料的月份為 0 */
export async function getMonthlyTrend(
  endMonth: MonthString,
  count = 6,
): Promise<MonthlyTotal[]> {
  notImplemented(endMonth, count)
}

/** 當月預算、已花費、剩餘與比例 */
export async function getBudgetStatus(
  month: MonthString,
): Promise<BudgetStatus> {
  notImplemented(month)
}
