import type { Account, Category, Transaction } from '../../data'

/* 列表測試用的假資料（資料層實作完成前，測試以 mock 取代 hooks） */

const meta = { createdAt: 0, updatedAt: 0, deletedAt: null }

export const accounts: Account[] = [
  {
    id: 'cash',
    name: '現金',
    type: 'cash',
    currency: 'TWD',
    initialBalance: 0,
    icon: null,
    color: null,
    order: 0,
    archived: false,
    ...meta,
  },
  {
    id: 'bank',
    name: '銀行',
    type: 'bank',
    currency: 'TWD',
    initialBalance: 0,
    icon: null,
    color: null,
    order: 1,
    archived: false,
    ...meta,
  },
]

export const categories: Category[] = [
  {
    id: 'food',
    name: '餐飲',
    kind: 'expense',
    icon: '🍜',
    color: 'orange',
    order: 0,
    archived: false,
    builtinKey: 'food',
    ...meta,
  },
  {
    id: 'traffic',
    name: '交通',
    kind: 'expense',
    icon: '🚌',
    color: 'blue',
    order: 1,
    archived: false,
    builtinKey: 'transport',
    ...meta,
  },
  {
    id: 'salary',
    name: '薪水',
    kind: 'income',
    icon: '💰',
    color: 'green',
    order: 0,
    archived: false,
    builtinKey: 'salary',
    ...meta,
  },
]

let seq = 0
export function expense(
  date: string,
  amount: number,
  note = '',
  categoryId = 'food',
): Transaction {
  return {
    id: `t${++seq}`,
    type: 'expense',
    date,
    amount,
    currency: 'TWD',
    note,
    accountId: 'cash',
    categoryId,
    toAccountId: null,
    ...meta,
  }
}
export function income(date: string, amount: number, note = ''): Transaction {
  return {
    id: `t${++seq}`,
    type: 'income',
    date,
    amount,
    currency: 'TWD',
    note,
    accountId: 'bank',
    categoryId: 'salary',
    toAccountId: null,
    ...meta,
  }
}
export function transfer(date: string, amount: number, note = ''): Transaction {
  return {
    id: `t${++seq}`,
    type: 'transfer',
    date,
    amount,
    currency: 'TWD',
    note,
    accountId: 'bank',
    toAccountId: 'cash',
    categoryId: null,
    ...meta,
  }
}
