import type { Account, Category, Transaction } from '../../data'

const base = { createdAt: 0, updatedAt: 0, deletedAt: null }

export function account(
  id: string,
  name: string,
  extra: Partial<Account> = {},
): Account {
  return {
    ...base,
    id,
    name,
    type: 'cash',
    currency: 'TWD',
    initialBalance: 0,
    icon: null,
    color: null,
    order: 0,
    archived: false,
    ...extra,
  }
}

export function category(
  id: string,
  name: string,
  kind: 'expense' | 'income',
  extra: Partial<Category> = {},
): Category {
  return {
    ...base,
    id,
    name,
    kind,
    icon: '🏷️',
    color: 'gray',
    order: 0,
    archived: false,
    builtinKey: null,
    ...extra,
  }
}

export function expense(
  id: string,
  accountId: string,
  categoryId: string,
  extra: Partial<Transaction> = {},
): Transaction {
  return {
    ...base,
    id,
    type: 'expense',
    date: '2026-12-01',
    amount: 100,
    currency: 'TWD',
    note: '',
    accountId,
    categoryId,
    toAccountId: null,
    ...extra,
  } as Transaction
}

export const ACCOUNTS = [
  account('cash', '現金', { icon: '💵' }),
  account('bank', '銀行'),
  account('old', '舊卡', { archived: true }),
]

export const CATEGORIES = [
  category('food', '餐飲', 'expense', { icon: '🍜' }),
  category('drinks', '飲料', 'expense', { icon: '🧋' }),
  category('transport', '交通', 'expense', { icon: '🚇' }),
  category('gone', '舊分類', 'expense', { archived: true }),
  category('salary', '薪水', 'income', { icon: '💰' }),
  category('bonus', '獎金', 'income'),
]
