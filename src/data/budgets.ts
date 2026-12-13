import { isValidMonthString } from './dates'
import { db, isLive, newId, now } from './db'
import { DataError } from './errors'
import { getSettings } from './settings'
import type { Budget, MinorUnits, MonthString } from './types'

/**
 * 某月適用的整體預算：effectiveFrom ≤ month 的最新一筆；沒有則 undefined。
 * 回傳的 amount 為 null 表示該月起已取消預算。
 */
export async function getMonthlyBudget(
  month: MonthString,
): Promise<Budget | undefined> {
  const rows = await db.budgets
    .where('effectiveFrom')
    .belowOrEqual(month)
    .filter((b) => isLive(b) && b.categoryId === null)
    .toArray()
  return rows.reduce<Budget | undefined>(
    (best, b) =>
      !best ||
      b.effectiveFrom > best.effectiveFrom ||
      (b.effectiveFrom === best.effectiveFrom && b.updatedAt > best.updatedAt)
        ? b
        : best,
    undefined,
  )
}

/**
 * 設定從 fromMonth 起的每月整體預算（同月已有就覆寫）。
 * amount 為 null 表示從該月起不設預算。
 */
export async function setMonthlyBudget(
  fromMonth: MonthString,
  amount: MinorUnits | null,
): Promise<void> {
  if (!isValidMonthString(fromMonth)) {
    throw new DataError('INVALID_DATE', `月份格式錯誤：${fromMonth}`)
  }
  if (amount !== null && !(Number.isSafeInteger(amount) && amount >= 0)) {
    throw new DataError('INVALID_AMOUNT', '預算必須是 0 以上的整數')
  }
  const { baseCurrency } = await getSettings()
  await db.transaction('rw', db.budgets, async () => {
    const t = now()
    const existing = await db.budgets
      .where('effectiveFrom')
      .equals(fromMonth)
      .filter((b) => isLive(b) && b.categoryId === null)
      .first()
    if (existing) {
      await db.budgets.put({ ...existing, amount, updatedAt: t })
      return
    }
    await db.budgets.add({
      id: newId(),
      createdAt: t,
      updatedAt: t,
      deletedAt: null,
      effectiveFrom: fromMonth,
      amount,
      currency: baseCurrency,
      categoryId: null,
    })
  })
}
