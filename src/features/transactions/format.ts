import { parseDateString, type DateString, type MonthString } from '../../data'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

/** '2026-12-13' → '12月13日 週日'；今天、昨天另外標示 */
export function formatDayHeader(
  date: DateString,
  todayDate: DateString,
): string {
  const d = parseDateString(date)
  const base = `${d.getMonth() + 1}月${d.getDate()}日 週${WEEKDAYS[d.getDay()]}`
  if (date === todayDate) return `今天 · ${base}`
  const yesterday = parseDateString(todayDate)
  yesterday.setDate(yesterday.getDate() - 1)
  if (d.getTime() === yesterday.getTime()) return `昨天 · ${base}`
  return base
}

/** '2026-12' → '2026年12月' */
export function formatMonth(month: MonthString): string {
  const [y, m] = month.split('-')
  return `${y}年${Number(m)}月`
}

/** '2026-12-13' → '2026/12/13' */
export function formatDate(date: DateString): string {
  return date.replaceAll('-', '/')
}
