import { describe, expect, it } from 'vitest'
import type { Account, Category, Transaction } from '../../data'
import { buildTransactionsCsv, escapeCsvField, neutralizeFormula } from './csv'

const base = { createdAt: 1, updatedAt: 1, deletedAt: null }

const accounts: Account[] = [
  {
    ...base,
    id: 'a1',
    name: '現金',
    type: 'cash',
    currency: 'TWD',
    initialBalance: 0,
    icon: null,
    color: null,
    order: 0,
    archived: false,
  },
  {
    ...base,
    id: 'a2',
    name: '玉山銀行',
    type: 'bank',
    currency: 'TWD',
    initialBalance: 0,
    icon: null,
    color: null,
    order: 1,
    archived: true,
  },
]

const categories: Category[] = [
  {
    ...base,
    id: 'c1',
    name: '餐飲',
    kind: 'expense',
    icon: '🍜',
    color: 'orange',
    order: 0,
    archived: false,
    builtinKey: 'food',
  },
  {
    ...base,
    id: 'c2',
    name: '薪水',
    kind: 'income',
    icon: '💰',
    color: 'green',
    order: 0,
    archived: false,
    builtinKey: 'salary',
  },
]

const transactions: Transaction[] = [
  {
    ...base,
    createdAt: 5,
    id: 't3',
    type: 'transfer',
    date: '2026-12-02',
    amount: 3000,
    currency: 'TWD',
    note: '',
    accountId: 'a2',
    toAccountId: 'a1',
    categoryId: null,
  },
  {
    ...base,
    id: 't1',
    type: 'expense',
    date: '2026-12-01',
    amount: 150,
    currency: 'TWD',
    note: '牛肉麵, 加蛋 "大碗"',
    accountId: 'a1',
    categoryId: 'c1',
    toAccountId: null,
  },
  {
    ...base,
    id: 't2',
    type: 'income',
    date: '2026-12-01',
    createdAt: 2,
    amount: 1234,
    currency: 'USD',
    note: '=HYPERLINK("x")',
    accountId: 'a2',
    categoryId: 'c2',
    toAccountId: null,
  },
  {
    ...base,
    id: 't4',
    type: 'expense',
    date: '2026-12-03',
    amount: 99,
    currency: 'TWD',
    note: '已刪除',
    accountId: 'a1',
    categoryId: 'c1',
    toAccountId: null,
    deletedAt: 10,
  },
]

describe('CSV 匯出', () => {
  const csv = buildTransactionsCsv(transactions, accounts, categories)

  it('開頭有 UTF-8 BOM，用 CRLF 換行，讓 Excel 正確辨識中文', () => {
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    expect(csv).toContain('\r\n')
    const bytes = new TextEncoder().encode(csv)
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
  })

  it('依日期排序、支出為負數、略過已刪除、轉帳顯示兩個帳戶', () => {
    const lines = csv.slice(1).split('\r\n')
    expect(lines).toEqual([
      '日期,類型,金額,幣別,分類,帳戶,轉入帳戶,備註',
      '2026-12-01,支出,-150,TWD,餐飲,現金,,"牛肉麵, 加蛋 ""大碗"""',
      `2026-12-01,收入,12.34,USD,薪水,玉山銀行,,"'=HYPERLINK(""x"")"`,
      '2026-12-02,轉帳,3000,TWD,,玉山銀行,現金,',
    ])
  })

  it('跳脫逗號、引號、換行與公式開頭', () => {
    expect(escapeCsvField('a,b')).toBe('"a,b"')
    expect(escapeCsvField('a\nb')).toBe('"a\nb"')
    expect(neutralizeFormula('+1')).toBe("'+1")
    expect(neutralizeFormula('-SUM(A1)')).toBe("'-SUM(A1)")
    expect(escapeCsvField('早餐')).toBe('早餐')
  })
})
