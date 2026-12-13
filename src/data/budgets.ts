import { notImplemented } from './notImplemented'
import type { Budget, MinorUnits, MonthString } from './types'

/**
 * 某月適用的整體預算：effectiveFrom ≤ month 的最新一筆；沒有則 undefined。
 * 回傳的 amount 為 null 表示該月起已取消預算。
 */
export async function getMonthlyBudget(
  month: MonthString,
): Promise<Budget | undefined> {
  notImplemented(month)
}

/**
 * 設定從 fromMonth 起的每月整體預算（同月已有就覆寫）。
 * amount 為 null 表示從該月起不設預算。
 */
export async function setMonthlyBudget(
  fromMonth: MonthString,
  amount: MinorUnits | null,
): Promise<void> {
  notImplemented(fromMonth, amount)
}
