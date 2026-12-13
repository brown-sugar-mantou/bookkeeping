import type { DateString, MonthString } from './types'

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const MONTH_RE = /^(\d{4})-(\d{2})$/

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0')
}

/** 以本機時區把 Date 轉成 'YYYY-MM-DD' */
export function toDateString(date: Date): DateString {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** 今天（本機時區） */
export function today(now: Date = new Date()): DateString {
  return toDateString(now)
}

/** 本月（本機時區） */
export function currentMonth(now: Date = new Date()): MonthString {
  return monthOf(toDateString(now))
}

/** 'YYYY-MM-DD' → 本機時區當天 00:00 的 Date */
export function parseDateString(date: DateString): Date {
  const match = DATE_RE.exec(date)
  if (!match) throw new RangeError(`不是合法日期：${date}`)
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

export function isValidDateString(value: string): value is DateString {
  const match = DATE_RE.exec(value)
  if (!match) return false
  const d = parseDateString(value)
  return (
    d.getFullYear() === Number(match[1]) &&
    d.getMonth() + 1 === Number(match[2]) &&
    d.getDate() === Number(match[3])
  )
}

export function isValidMonthString(value: string): value is MonthString {
  const match = MONTH_RE.exec(value)
  return !!match && Number(match[2]) >= 1 && Number(match[2]) <= 12
}

/** '2026-12-13' → '2026-12' */
export function monthOf(date: DateString): MonthString {
  return date.slice(0, 7)
}

/** 月份加減：addMonths('2026-01', -1) === '2025-12' */
export function addMonths(month: MonthString, delta: number): MonthString {
  const match = MONTH_RE.exec(month)
  if (!match) throw new RangeError(`不是合法月份：${month}`)
  const index = Number(match[1]) * 12 + Number(match[2]) - 1 + delta
  return `${pad(Math.floor(index / 12), 4)}-${pad((index % 12) + 1)}`
}

/** 日期加減天數 */
export function addDays(date: DateString, delta: number): DateString {
  const d = parseDateString(date)
  d.setDate(d.getDate() + delta)
  return toDateString(d)
}

/** 該月第一天與最後一天：monthRange('2026-02') → { start: '2026-02-01', end: '2026-02-28' } */
export function monthRange(month: MonthString): {
  start: DateString
  end: DateString
} {
  const start = `${month}-01`
  const end = addDays(`${addMonths(month, 1)}-01`, -1)
  return { start, end }
}

/** 該月每一天，依日期遞增 */
export function daysInMonth(month: MonthString): DateString[] {
  const { start, end } = monthRange(month)
  const days: DateString[] = []
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d)
  return days
}
