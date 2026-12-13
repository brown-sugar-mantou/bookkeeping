import { describe, expect, it } from 'vitest'
import { groupByDay, totals } from './grouping'
import { expense, income, transfer } from './testData'

describe('groupByDay', () => {
  it('空陣列沒有列', () => {
    expect(groupByDay([])).toEqual([])
  })

  it('依日期插入標題並計算每日小計（轉帳不計）', () => {
    const list = [
      expense('2026-12-13', 150),
      income('2026-12-13', 1000),
      transfer('2026-12-13', 500),
      expense('2026-12-12', 80),
      expense('2026-12-12', 20),
    ]
    const rows = groupByDay(list)
    expect(rows.map((r) => r.kind)).toEqual([
      'day',
      'transaction',
      'transaction',
      'transaction',
      'day',
      'transaction',
      'transaction',
    ])
    expect(rows[0]).toMatchObject({
      date: '2026-12-13',
      income: 1000,
      expense: 150,
    })
    expect(rows[4]).toMatchObject({
      date: '2026-12-12',
      income: 0,
      expense: 100,
    })
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length)
  })

  it('totals 合計收入與支出', () => {
    expect(
      totals([
        expense('2026-12-01', 30),
        income('2026-12-01', 99),
        transfer('2026-12-01', 7),
      ]),
    ).toEqual({ income: 99, expense: 30 })
  })
})
