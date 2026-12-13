import type {
  Account,
  BudgetStatus,
  Category,
  CategoryTotal,
  MonthlyTotal,
  MonthSummary,
  Transaction,
} from '../../data'

/*
 * 測試用固定資料（只給 T5 的畫面測試用）。數字刻意互相一致：
 * 12 月支出 = 分類加總 = 5,750；收入 50,000。
 */

const base = { createdAt: 0, updatedAt: 0, deletedAt: null }

function cat(
  id: string,
  name: string,
  icon: string,
  kind: 'expense' | 'income' = 'expense',
): Category {
  return {
    ...base,
    id,
    name,
    kind,
    icon,
    color: 'orange',
    order: 0,
    archived: false,
    builtinKey: null,
  }
}

export const CATEGORIES: Category[] = [
  cat('food', '餐飲', '🍜'),
  cat('traffic', '交通', '🚌'),
  cat('shop', '購物', '🛍️'),
  cat('fun', '娛樂', '🎮'),
  cat('home', '居家', '🏠'),
  cat('health', '醫療', '💊'),
  cat('edu', '學習', '📚'),
  cat('salary', '薪水', '💰', 'income'),
]

export const ACCOUNTS: Account[] = [
  {
    ...base,
    id: 'cash',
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
    id: 'bank',
    name: '銀行',
    type: 'bank',
    currency: 'TWD',
    initialBalance: 0,
    icon: null,
    color: null,
    order: 1,
    archived: false,
  },
]

export const SUMMARY: MonthSummary = {
  month: '2026-12',
  income: 50000,
  expense: 5750,
  net: 44250,
  count: 9,
}

/** 7 個支出分類，圓餅圖應合併成 6 塊 */
export const EXPENSE_TOTALS: CategoryTotal[] = [
  { categoryId: 'food', total: 2400, count: 3 },
  { categoryId: 'shop', total: 1500, count: 1 },
  { categoryId: 'traffic', total: 800, count: 1 },
  { categoryId: 'fun', total: 500, count: 1 },
  { categoryId: 'home', total: 300, count: 1 },
  { categoryId: 'health', total: 150, count: 1 },
  { categoryId: 'edu', total: 100, count: 1 },
]

export const TREND: MonthlyTotal[] = [
  { month: '2026-07', income: 48000, expense: 21000 },
  { month: '2026-08', income: 48000, expense: 19000 },
  { month: '2026-09', income: 50000, expense: 0 },
  { month: '2026-10', income: 0, expense: 0 },
  { month: '2026-11', income: 50000, expense: 22000 },
  { month: '2026-12', income: 50000, expense: 5750 },
]

export const BUDGET: BudgetStatus = {
  month: '2026-12',
  budget: 20000,
  spent: 5750,
  remaining: 14250,
  ratio: 0.2875,
}

function tx(
  id: string,
  date: string,
  amount: number,
  categoryId: string,
  note = '',
): Transaction {
  return {
    ...base,
    id,
    type: 'expense',
    date,
    amount,
    currency: 'TWD',
    note,
    accountId: 'cash',
    categoryId,
    toAccountId: null,
  }
}

export const RECENT: Transaction[] = [
  tx('t1', '2026-12-13', 120, 'food', '午餐'),
  {
    ...base,
    id: 't2',
    type: 'transfer',
    date: '2026-12-12',
    amount: 3000,
    currency: 'TWD',
    note: '',
    accountId: 'bank',
    toAccountId: 'cash',
    categoryId: null,
  },
  {
    ...base,
    id: 't3',
    type: 'income',
    date: '2026-12-05',
    amount: 50000,
    currency: 'TWD',
    note: '',
    accountId: 'bank',
    categoryId: 'salary',
    toAccountId: null,
  },
  tx('t4', '2026-12-04', 1500, 'shop', '外套'),
  tx('t5', '2026-12-03', 800, 'traffic'),
]

export const FOOD_TXS: Transaction[] = [
  tx('f1', '2026-12-13', 120, 'food', '午餐'),
  tx('f2', '2026-12-10', 1980, 'food', '聚餐'),
  tx('f3', '2026-12-02', 300, 'food'),
]
