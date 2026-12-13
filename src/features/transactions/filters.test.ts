import { describe, expect, it } from 'vitest'
import {
  EMPTY_FILTER_OPTIONS,
  countActiveFilters,
  isNarrowed,
  toTransactionFilter,
  type ListQuery,
} from './filters'

const base: ListQuery = {
  period: { kind: 'month', month: '2026-12' },
  search: '',
  options: EMPTY_FILTER_OPTIONS,
}

function q(
  patch: Omit<Partial<ListQuery>, 'options'> & {
    options?: Partial<ListQuery['options']>
  },
): ListQuery {
  return {
    ...base,
    ...patch,
    options: { ...EMPTY_FILTER_OPTIONS, ...patch.options },
  }
}

describe('toTransactionFilter', () => {
  it('預設只限定月份', () => {
    expect(toTransactionFilter(base)).toEqual({ month: '2026-12' })
    expect(countActiveFilters(base)).toBe(0)
    expect(isNarrowed(base)).toBe(false)
  })

  it('全部期間不帶日期條件', () => {
    expect(toTransactionFilter(q({ period: { kind: 'all' } }))).toEqual({})
  })

  it('自訂區間：只有起日、只有迄日、起迄顛倒會自動對調', () => {
    expect(
      toTransactionFilter(
        q({ period: { kind: 'range', from: '2026-01-01', to: null } }),
      ),
    ).toEqual({ from: '2026-01-01' })
    expect(
      toTransactionFilter(
        q({ period: { kind: 'range', from: null, to: '2026-03-31' } }),
      ),
    ).toEqual({ to: '2026-03-31' })
    expect(
      toTransactionFilter(
        q({ period: { kind: 'range', from: '2026-03-31', to: '2026-01-01' } }),
      ),
    ).toEqual({ from: '2026-01-01', to: '2026-03-31' })
  })

  it('搜尋去掉前後空白，空白字串不算', () => {
    expect(toTransactionFilter(q({ search: '  午餐 ' }))).toEqual({
      month: '2026-12',
      search: '午餐',
    })
    expect(toTransactionFilter(q({ search: '   ' }))).toEqual({
      month: '2026-12',
    })
    expect(isNarrowed(q({ search: '午餐' }))).toBe(true)
  })

  it('類型：三種都選等於不限', () => {
    expect(toTransactionFilter(q({ options: { types: ['expense'] } }))).toEqual(
      {
        month: '2026-12',
        types: ['expense'],
      },
    )
    expect(
      toTransactionFilter(
        q({ options: { types: ['expense', 'income', 'transfer'] } }),
      ),
    ).toEqual({ month: '2026-12' })
  })

  it('選了分類時拿掉轉帳類型（轉帳沒有分類）', () => {
    expect(
      toTransactionFilter(
        q({
          options: { types: ['expense', 'transfer'], categoryIds: ['food'] },
        }),
      ),
    ).toEqual({ month: '2026-12', types: ['expense'], categoryIds: ['food'] })
  })

  it('只選轉帳時忽略分類', () => {
    expect(
      toTransactionFilter(
        q({ options: { types: ['transfer'], categoryIds: ['food'] } }),
      ),
    ).toEqual({ month: '2026-12', types: ['transfer'] })
  })

  it('分類 + 帳戶 + 搜尋 + 區間全部組合', () => {
    const query = q({
      period: { kind: 'range', from: '2026-01-01', to: '2026-06-30' },
      search: '咖啡',
      options: {
        types: ['expense', 'income'],
        categoryIds: ['food', 'drink'],
        accountIds: ['cash'],
      },
    })
    expect(toTransactionFilter(query)).toEqual({
      from: '2026-01-01',
      to: '2026-06-30',
      types: ['expense', 'income'],
      categoryIds: ['food', 'drink'],
      accountIds: ['cash'],
      search: '咖啡',
    })
    // 類型、分類、帳戶、期間各算一項；搜尋不算
    expect(countActiveFilters(query)).toBe(4)
  })

  it('不會共用呼叫端的陣列', () => {
    const options = {
      types: ['expense' as const],
      categoryIds: ['a'],
      accountIds: ['b'],
    }
    const filter = toTransactionFilter(q({ options }))
    expect(filter.types).not.toBe(options.types)
    expect(filter.categoryIds).not.toBe(options.categoryIds)
    expect(filter.accountIds).not.toBe(options.accountIds)
  })
})
