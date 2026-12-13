import { currentMonth, isValidMonthString, type MonthString } from '../../data'

/** 'YYYY-MM' → '2026 年 12 月' */
export function formatMonth(month: MonthString): string {
  const [y, m] = month.split('-')
  return `${y} 年 ${Number(m)} 月`
}

/** 'YYYY-MM' → '12 月'（圖表座標用） */
export function shortMonth(month: MonthString): string {
  return `${Number(month.slice(5, 7))} 月`
}

/** 'YYYY-MM-DD' → '12/13' */
export function shortDate(date: string): string {
  return `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`
}

/** 從網址參數取月份；不合法或在未來時回傳本月 */
export function monthFromParam(
  value: string | null,
  now: Date = new Date(),
): MonthString {
  const thisMonth = currentMonth(now)
  if (value && isValidMonthString(value) && value <= thisMonth) return value
  return thisMonth
}
