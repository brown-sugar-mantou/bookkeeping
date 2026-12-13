import type { DateString, MinorUnits, Transaction } from '../../data'

export interface DayHeaderRow {
  kind: 'day'
  key: string
  date: DateString
  income: MinorUnits
  expense: MinorUnits
}

export interface TransactionRowItem {
  kind: 'transaction'
  key: string
  transaction: Transaction
}

export type ListRow = DayHeaderRow | TransactionRowItem

/**
 * 把（已依日期新到舊排序的）交易攤平成「日期標題 + 交易」的列，
 * 標題帶當日收入與支出小計（轉帳不計）。
 */
export function groupByDay(transactions: readonly Transaction[]): ListRow[] {
  const rows: ListRow[] = []
  let header: DayHeaderRow | null = null
  for (const t of transactions) {
    if (!header || header.date !== t.date) {
      header = {
        kind: 'day',
        key: `day-${t.date}`,
        date: t.date,
        income: 0,
        expense: 0,
      }
      rows.push(header)
    }
    if (t.type === 'income') header.income += t.amount
    else if (t.type === 'expense') header.expense += t.amount
    rows.push({ kind: 'transaction', key: t.id, transaction: t })
  }
  return rows
}

/** 整個列表的收入與支出合計（轉帳不計） */
export function totals(transactions: readonly Transaction[]): {
  income: MinorUnits
  expense: MinorUnits
} {
  let income = 0
  let expense = 0
  for (const t of transactions) {
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expense += t.amount
  }
  return { income, expense }
}
