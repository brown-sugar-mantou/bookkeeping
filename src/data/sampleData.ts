import { createAccount, listAccounts } from './accounts'
import { setMonthlyBudget } from './budgets'
import { listCategories } from './categories'
import {
  addDays,
  addMonths,
  monthOf,
  monthRange,
  today as todayOf,
} from './dates'
import { db, newId, now } from './db'
import { initDatabase } from './setup'
import type { Account, Category, Id, Transaction } from './types'

export interface SampleDataOptions {
  /** 往前填幾個月（含本月），預設 6 */
  months?: number
  /** 平均每天幾筆，預設 3 */
  perDay?: number
  /** 亂數種子，相同種子產生相同資料，預設 1 */
  seed?: number
  /** 以這天為「今天」，預設真的今天 */
  today?: string
}

/** 可重現的亂數（mulberry32） */
function random(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 各支出分類的金額範圍（元）與出現權重 */
const EXPENSE_PROFILE: Record<
  string,
  [min: number, max: number, weight: number]
> = {
  food: [60, 350, 30],
  drinks: [35, 90, 15],
  groceries: [50, 600, 8],
  transport: [20, 200, 15],
  shopping: [200, 3000, 5],
  entertainment: [150, 1200, 4],
  phone: [499, 999, 0],
  medical: [150, 800, 2],
  education: [300, 1500, 1],
  social: [300, 2000, 2],
  'other-expense': [50, 500, 2],
}

const NOTES = [
  '',
  '',
  '',
  '午餐',
  '晚餐',
  '便利商店',
  '捷運',
  '咖啡',
  '超市',
  '聚餐',
]

/**
 * 填入範例資料（開發與測試用）：建立幾個帳戶，產生支出、收入、轉帳與預算。
 * 會先呼叫 initDatabase()。回傳新增的交易筆數。
 */
export async function seedSampleData(
  options: SampleDataOptions = {},
): Promise<number> {
  const months = options.months ?? 6
  const perDay = options.perDay ?? 3
  const rand = random(options.seed ?? 1)
  const end = options.today ?? todayOf()
  const int = (min: number, max: number) =>
    Math.floor(min + rand() * (max - min + 1))

  await initDatabase()
  const existing = await listAccounts()
  const cash = existing.find((a) => a.type === 'cash') ?? existing[0]
  const bank = await createAccount({
    name: '範例銀行',
    type: 'bank',
    initialBalance: 80000,
  })
  const card = await createAccount({ name: '範例信用卡', type: 'credit' })
  const wallet = await createAccount({ name: '範例電子支付', type: 'ewallet' })
  const spendAccounts: Account[] = [cash, cash, card, card, wallet]

  const categories = await listCategories()
  const byKey = new Map<string, Category>()
  for (const c of categories) if (c.builtinKey) byKey.set(c.builtinKey, c)
  const weighted: Category[] = []
  for (const [key, [, , weight]] of Object.entries(EXPENSE_PROFILE)) {
    const category = byKey.get(key)
    if (category) for (let i = 0; i < weight; i++) weighted.push(category)
  }

  const rows: Transaction[] = []
  let createdAt = now()
  const base = () => ({
    id: newId(),
    createdAt: createdAt++,
    updatedAt: createdAt,
    deletedAt: null,
    currency: 'TWD',
  })
  const expense = (
    date: string,
    accountId: Id,
    category: Category,
    amount: number,
    note = '',
  ) =>
    rows.push({
      ...base(),
      type: 'expense',
      date,
      amount,
      note,
      accountId,
      categoryId: category.id,
      toAccountId: null,
    })
  const income = (
    date: string,
    accountId: Id,
    category: Category,
    amount: number,
    note = '',
  ) =>
    rows.push({
      ...base(),
      type: 'income',
      date,
      amount,
      note,
      accountId,
      categoryId: category.id,
      toAccountId: null,
    })
  const transfer = (
    date: string,
    from: Id,
    to: Id,
    amount: number,
    note = '',
  ) =>
    rows.push({
      ...base(),
      type: 'transfer',
      date,
      amount,
      note,
      accountId: from,
      toAccountId: to,
      categoryId: null,
    })

  const firstMonth = addMonths(monthOf(end), -(months - 1))
  for (let m = 0; m < months; m++) {
    const month = addMonths(firstMonth, m)
    const { start, end: monthEnd } = monthRange(month)
    const last = monthEnd < end ? monthEnd : end
    for (let date = start; date <= last; date = addDays(date, 1)) {
      const count = int(0, perDay * 2)
      for (let i = 0; i < count; i++) {
        const category = weighted[int(0, weighted.length - 1)]
        const [min, max] = EXPENSE_PROFILE[category.builtinKey ?? ''] ?? [
          50, 500,
        ]
        const account = spendAccounts[int(0, spendAccounts.length - 1)]
        expense(
          date,
          account.id,
          category,
          int(min, max),
          NOTES[int(0, NOTES.length - 1)],
        )
      }
      const dom = Number(date.slice(8))
      const salary = byKey.get('salary')
      const housing = byKey.get('housing')
      const phone = byKey.get('phone')
      if (dom === 5 && salary) income(date, bank.id, salary, 52000, '薪水')
      if (dom === 5 && housing) expense(date, bank.id, housing, 15000, '房租')
      if (dom === 10 && phone) expense(date, card.id, phone, 599, '手機月租')
      if (dom === 15)
        transfer(date, bank.id, card.id, int(8000, 15000), '繳卡費')
      if (dom === 20) transfer(date, bank.id, cash.id, 5000, '領現金')
      if (dom === 25) transfer(date, bank.id, wallet.id, 2000, '儲值')
    }
    if (m === 0) await setMonthlyBudget(month, 30000)
  }

  await db.transactions.bulkAdd(rows)
  return rows.length
}
