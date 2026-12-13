import { describe, expect, it } from 'vitest'
import {
  addDays,
  addMonths,
  currentMonth,
  daysInMonth,
  isValidDateString,
  isValidMonthString,
  monthOf,
  monthRange,
  toDateString,
  today,
} from './dates'

describe('dates', () => {
  it('用本機時區轉日期字串（深夜不會變成前一天）', () => {
    expect(toDateString(new Date(2026, 0, 1, 23, 59))).toBe('2026-01-01')
    expect(toDateString(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01')
    expect(today(new Date(2026, 11, 13, 8))).toBe('2026-12-13')
    expect(currentMonth(new Date(2026, 11, 31, 23, 59))).toBe('2026-12')
  })

  it('驗證日期與月份', () => {
    expect(isValidDateString('2024-02-29')).toBe(true)
    expect(isValidDateString('2026-02-29')).toBe(false)
    expect(isValidDateString('2026-13-01')).toBe(false)
    expect(isValidDateString('2026-1-01')).toBe(false)
    expect(isValidMonthString('2026-12')).toBe(true)
    expect(isValidMonthString('2026-00')).toBe(false)
  })

  it('月份運算跨年', () => {
    expect(monthOf('2026-12-13')).toBe('2026-12')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-03', -14)).toBe('2025-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29')
  })

  it('月份範圍', () => {
    expect(monthRange('2026-02')).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    })
    expect(monthRange('2024-02').end).toBe('2024-02-29')
    expect(daysInMonth('2026-04')).toHaveLength(30)
  })
})
