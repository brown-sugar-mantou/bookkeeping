import { describe, expect, it } from 'vitest'
import { OTHER_SLICE_ID, percentOf, toPieSlices } from './pie'
import { EXPENSE_TOTALS } from './testData'

describe('toPieSlices', () => {
  it('6 類以內照原樣依金額排序', () => {
    const slices = toPieSlices([
      { categoryId: 'a', total: 100, count: 1 },
      { categoryId: 'b', total: 300, count: 2 },
    ])
    expect(slices.map((s) => s.id)).toEqual(['b', 'a'])
    expect(slices.every((s) => s.mergedIds.length === 0)).toBe(true)
  })

  it('剛好 6 類不合併', () => {
    expect(toPieSlices(EXPENSE_TOTALS.slice(0, 6))).toHaveLength(6)
  })

  it('超過 6 類時保留前 5 名，其餘合併為「其他」', () => {
    const slices = toPieSlices(EXPENSE_TOTALS)
    expect(slices).toHaveLength(6)
    expect(slices.slice(0, 5).map((s) => s.id)).toEqual([
      'food',
      'shop',
      'traffic',
      'fun',
      'home',
    ])
    expect(slices[5]).toEqual({
      id: OTHER_SLICE_ID,
      total: 250,
      count: 2,
      mergedIds: ['health', 'edu'],
    })
    // 合併後總額不變
    const sum = (xs: { total: number }[]) => xs.reduce((s, x) => s + x.total, 0)
    expect(sum(slices)).toBe(sum(EXPENSE_TOTALS))
  })

  it('略過金額為 0 的分類、空陣列回傳空陣列', () => {
    expect(toPieSlices([{ categoryId: 'a', total: 0, count: 0 }])).toEqual([])
    expect(toPieSlices([])).toEqual([])
  })
})

describe('percentOf', () => {
  it('四捨五入到整數，總額為 0 時為 0', () => {
    expect(percentOf(2400, 5750)).toBe(42)
    expect(percentOf(1, 3)).toBe(33)
    expect(percentOf(5, 0)).toBe(0)
  })
})
