import { describe, expect, it } from 'vitest'
import {
  buildTransactionInput,
  createDraft,
  draftFromTransaction,
  orderCategoriesByRecent,
  recentCategoryIds,
  type EntryDraft,
} from './entryDraft'
import { ACCOUNTS, CATEGORIES, expense } from './testFixtures'

const active = {
  accounts: ACCOUNTS.filter((a) => !a.archived),
  categories: CATEGORIES.filter((c) => !c.archived),
}
const NOW = new Date(2026, 11, 13, 9)

describe('createDraft', () => {
  it('沒有交易時：支出、今天、第一個帳戶與分類', () => {
    const d = createDraft({ ...active, recent: [] }, NOW)
    expect(d).toMatchObject({
      type: 'expense',
      expr: '',
      accountId: 'cash',
      toAccountId: 'bank',
      expenseCategoryId: 'food',
      incomeCategoryId: 'salary',
      date: '2026-12-13',
    })
  })

  it('預設帶入最近一筆的帳戶與分類', () => {
    const recent = [
      expense('t2', 'bank', 'transport'),
      expense('t1', 'cash', 'drinks'),
    ]
    const d = createDraft({ ...active, recent }, NOW)
    expect(d.accountId).toBe('bank')
    expect(d.toAccountId).toBe('cash')
    expect(d.expenseCategoryId).toBe('transport')
  })

  it('最近一筆用的帳戶已封存時改用下一個可用帳戶', () => {
    const recent = [expense('t2', 'old', 'food'), expense('t1', 'bank', 'food')]
    expect(createDraft({ ...active, recent }, NOW).accountId).toBe('bank')
  })
})

describe('最近使用的分類排前面', () => {
  it('recentCategoryIds 依新到舊且不重複', () => {
    const recent = [
      expense('a', 'cash', 'transport'),
      expense('b', 'cash', 'food'),
      expense('c', 'cash', 'transport'),
    ]
    expect(recentCategoryIds(recent, 'expense')).toEqual(['transport', 'food'])
    expect(recentCategoryIds(recent, 'income')).toEqual([])
  })

  it('orderCategoriesByRecent 只把最近的移到前面，忽略已不可選的', () => {
    const expenseCats = active.categories.filter((c) => c.kind === 'expense')
    const ordered = orderCategoriesByRecent(expenseCats, ['transport', 'gone'])
    expect(ordered.map((c) => c.id)).toEqual(['transport', 'food', 'drinks'])
  })
})

describe('buildTransactionInput', () => {
  const base: EntryDraft = {
    ...createDraft({ ...active, recent: [] }, NOW),
    expr: '120+30',
    note: '  午餐 ',
  }

  it('支出：計算金額並修剪備註', () => {
    expect(buildTransactionInput(base, 'TWD')).toEqual({
      ok: true,
      input: {
        type: 'expense',
        date: '2026-12-13',
        amount: 150,
        accountId: 'cash',
        categoryId: 'food',
        note: '午餐',
      },
    })
  })

  it('收入使用收入分類', () => {
    const r = buildTransactionInput({ ...base, type: 'income' }, 'TWD')
    expect(r.ok && r.input).toMatchObject({
      type: 'income',
      categoryId: 'salary',
    })
  })

  it('轉帳', () => {
    const r = buildTransactionInput({ ...base, type: 'transfer' }, 'TWD')
    expect(r).toEqual({
      ok: true,
      input: {
        type: 'transfer',
        date: '2026-12-13',
        amount: 150,
        accountId: 'cash',
        toAccountId: 'bank',
        note: '午餐',
      },
    })
  })

  it.each([
    [{ expr: '' }, 'AMOUNT_REQUIRED'],
    [{ expr: '0' }, 'AMOUNT_NOT_POSITIVE'],
    [{ expr: '10-30' }, 'AMOUNT_NOT_POSITIVE'],
    [{ date: '2026-02-30' }, 'INVALID_DATE'],
    [{ accountId: null }, 'ACCOUNT_REQUIRED'],
    [{ expenseCategoryId: null }, 'CATEGORY_REQUIRED'],
    [{ type: 'transfer', toAccountId: null }, 'TO_ACCOUNT_REQUIRED'],
    [{ type: 'transfer', toAccountId: 'cash' }, 'SAME_ACCOUNT'],
  ] as [Partial<EntryDraft>, string][])('%o → %s', (patch, error) => {
    expect(buildTransactionInput({ ...base, ...patch }, 'TWD')).toEqual({
      ok: false,
      error,
    })
  })
})

describe('draftFromTransaction', () => {
  it('支出', () => {
    const tx = expense('t', 'bank', 'drinks', {
      amount: 65,
      date: '2026-12-01',
      note: '珍奶',
    })
    const d = draftFromTransaction(tx, { ...active, recent: [] })
    expect(d).toMatchObject({
      type: 'expense',
      expr: '65',
      accountId: 'bank',
      toAccountId: 'cash',
      expenseCategoryId: 'drinks',
      incomeCategoryId: 'salary',
      date: '2026-12-01',
      note: '珍奶',
    })
  })

  it('轉帳', () => {
    const tx = {
      ...expense('t', 'bank', 'x'),
      type: 'transfer',
      categoryId: null,
      toAccountId: 'cash',
    } as const
    const d = draftFromTransaction(tx, { ...active, recent: [] })
    expect(d).toMatchObject({
      type: 'transfer',
      accountId: 'bank',
      toAccountId: 'cash',
    })
  })
})
