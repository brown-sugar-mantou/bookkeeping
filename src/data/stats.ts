import { getMonthlyBudget } from './budgets'
import { addMonths, monthOf, monthRange } from './dates'
import { db, isLive } from './db'
import { getSettings } from './settings'
import type {
  BudgetStatus,
  CategoryKind,
  CategoryTotal,
  DailyTotal,
  DateString,
  ExpenseTransaction,
  IncomeTransaction,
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

type IncomeOrExpense = IncomeTransaction | ExpenseTransaction

/** 日期區間（含頭尾）內計入統計的收支交易 */
async function incomeExpenseBetween(
  start: DateString,
  end: DateString,
): Promise<IncomeOrExpense[]> {
  const { baseCurrency } = await getSettings()
  const rows = await db.transactions
    .where('date')
    .between(start, end, true, true)
    .toArray()
  return rows.filter(
    (tx): tx is IncomeOrExpense =>
      tx.type !== 'transfer' && isLive(tx) && tx.currency === baseCurrency,
  )
}

function inMonth(month: MonthString): Promise<IncomeOrExpense[]> {
  const { start, end } = monthRange(month)
  return incomeExpenseBetween(start, end)
}

/** 當月收入、支出、結餘 */
export async function getMonthSummary(
  month: MonthString,
): Promise<MonthSummary> {
  let income = 0
  let expense = 0
  const rows = await inMonth(month)
  for (const tx of rows) {
    if (tx.type === 'income') income += tx.amount
    else expense += tx.amount
  }
  return { month, income, expense, net: income - expense, count: rows.length }
}

/** 當月各分類加總，依 total 大到小；沒有交易的分類不列出 */
export async function getCategoryTotals(
  month: MonthString,
  kind: CategoryKind,
): Promise<CategoryTotal[]> {
  const totals = new Map<string, CategoryTotal>()
  for (const tx of await inMonth(month)) {
    if (tx.type !== kind) continue
    const entry = totals.get(tx.categoryId) ?? {
      categoryId: tx.categoryId,
      total: 0,
      count: 0,
    }
    entry.total += tx.amount
    entry.count += 1
    totals.set(tx.categoryId, entry)
  }
  return [...totals.values()].sort(
    (a, b) => b.total - a.total || b.count - a.count,
  )
}

/** 當月每日收支，依日期新到舊；只列出有交易的日子 */
export async function getDailyTotals(
  month: MonthString,
): Promise<DailyTotal[]> {
  const days = new Map<DateString, DailyTotal>()
  for (const tx of await inMonth(month)) {
    const entry = days.get(tx.date) ?? { date: tx.date, income: 0, expense: 0 }
    entry[tx.type] += tx.amount
    days.set(tx.date, entry)
  }
  return [...days.values()].sort((a, b) => (a.date < b.date ? 1 : -1))
}

/** 截至 endMonth（含）往前 count 個月的收支，依月份舊到新；沒資料的月份為 0 */
export async function getMonthlyTrend(
  endMonth: MonthString,
  count = 6,
): Promise<MonthlyTotal[]> {
  if (count <= 0) return []
  const startMonth = addMonths(endMonth, -(count - 1))
  const result: MonthlyTotal[] = []
  const byMonth = new Map<MonthString, MonthlyTotal>()
  for (let i = 0; i < count; i++) {
    const entry = { month: addMonths(startMonth, i), income: 0, expense: 0 }
    result.push(entry)
    byMonth.set(entry.month, entry)
  }
  const rows = await incomeExpenseBetween(
    monthRange(startMonth).start,
    monthRange(endMonth).end,
  )
  for (const tx of rows) {
    const entry = byMonth.get(monthOf(tx.date))
    if (entry) entry[tx.type] += tx.amount
  }
  return result
}

/** 當月預算、已花費、剩餘與比例 */
export async function getBudgetStatus(
  month: MonthString,
): Promise<BudgetStatus> {
  const [budgetRow, summary] = await Promise.all([
    getMonthlyBudget(month),
    getMonthSummary(month),
  ])
  const budget = budgetRow?.amount ?? null
  const spent = summary.expense
  return {
    month,
    budget,
    spent,
    remaining: budget === null ? null : budget - spent,
    ratio: budget === null || budget === 0 ? null : spent / budget,
  }
}
