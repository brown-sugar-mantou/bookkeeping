import { describe, expect, it } from 'vitest'
import { formatDate, formatDayHeader, formatMonth } from './format'

describe('format', () => {
  it('日期標題含星期，今天與昨天另外標示（含跨月）', () => {
    expect(formatDayHeader('2026-12-13', '2026-12-13')).toBe(
      '今天 · 12月13日 週日',
    )
    expect(formatDayHeader('2026-11-30', '2026-12-01')).toBe(
      '昨天 · 11月30日 週一',
    )
    expect(formatDayHeader('2026-12-01', '2026-12-13')).toBe('12月1日 週二')
  })

  it('月份與日期', () => {
    expect(formatMonth('2026-01')).toBe('2026年1月')
    expect(formatDate('2026-01-05')).toBe('2026/01/05')
  })
})
