import { describe, expect, it } from 'vitest'
import { formatMonth, monthFromParam, shortDate, shortMonth } from './month'

const NOW = new Date(2026, 11, 13)

describe('month helpers', () => {
  it('格式化月份與日期', () => {
    expect(formatMonth('2026-03')).toBe('2026 年 3 月')
    expect(shortMonth('2026-03')).toBe('3 月')
    expect(shortDate('2026-03-05')).toBe('3/5')
  })

  it('網址月份不合法或在未來時回到本月', () => {
    expect(monthFromParam('2026-10', NOW)).toBe('2026-10')
    expect(monthFromParam(null, NOW)).toBe('2026-12')
    expect(monthFromParam('2026-13', NOW)).toBe('2026-12')
    expect(monthFromParam('2027-01', NOW)).toBe('2026-12')
    expect(monthFromParam('abc', NOW)).toBe('2026-12')
  })
})
