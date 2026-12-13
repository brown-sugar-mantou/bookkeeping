import { describe, expect, it } from 'vitest'
import { archiveAccount, createAccount } from './accounts'
import { archiveCategory } from './categories'
import { isDataError } from './errors'
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  restoreTransaction,
  updateTransaction,
} from './transactions'
import { defaults, useFreshDatabase } from './testUtils'

describe('transactions', () => {
  useFreshDatabase()

  it('新增支出、收入、轉帳', async () => {
    const { cash, food, salary } = await defaults()
    const bank = await createAccount({ name: '銀行', type: 'bank' })
    const expense = await createTransaction({
      type: 'expense',
      date: '2026-12-13',
      amount: 120,
      accountId: cash.id,
      categoryId: food.id,
      note: ' 午餐 ',
    })
    expect(expense).toMatchObject({
      type: 'expense',
      currency: 'TWD',
      note: '午餐',
      toAccountId: null,
      deletedAt: null,
    })
    const income = await createTransaction({
      type: 'income',
      date: '2026-12-05',
      amount: 50000,
      accountId: bank.id,
      categoryId: salary.id,
    })
    expect(income.note).toBe('')
    const transfer = await createTransaction({
      type: 'transfer',
      date: '2026-12-13',
      amount: 1000,
      accountId: bank.id,
      toAccountId: cash.id,
    })
    expect(transfer).toMatchObject({ categoryId: null, toAccountId: cash.id })
    expect((await listTransactions()).map((t) => t.id)).toEqual([
      transfer.id,
      expense.id,
      income.id,
    ])
  })

  it('驗證：金額、日期、同帳戶轉帳、分類類型、封存', async () => {
    const { cash, food, salary } = await defaults()
    const base = {
      type: 'expense' as const,
      date: '2026-12-13',
      amount: 100,
      accountId: cash.id,
      categoryId: food.id,
    }
    const fails = (
      input: Parameters<typeof createTransaction>[0],
      code: string,
    ) =>
      expect(createTransaction(input)).rejects.toSatisfy((e) =>
        isDataError(e, code as never),
      )
    await fails({ ...base, amount: 0 }, 'INVALID_AMOUNT')
    await fails({ ...base, amount: 1.5 }, 'INVALID_AMOUNT')
    await fails({ ...base, date: '2026-02-30' }, 'INVALID_DATE')
    await fails({ ...base, categoryId: salary.id }, 'CATEGORY_KIND_MISMATCH')
    await fails({ ...base, categoryId: 'nope' }, 'NOT_FOUND')
    await fails({ ...base, accountId: 'nope' }, 'NOT_FOUND')
    await fails(
      {
        type: 'transfer',
        date: '2026-12-13',
        amount: 1,
        accountId: cash.id,
        toAccountId: cash.id,
      },
      'SAME_ACCOUNT',
    )
    await archiveCategory(food.id)
    await fails(base, 'ARCHIVED')
  })

  it('編輯可沿用已封存的帳戶與分類，也可改類型', async () => {
    const { cash, food, transport } = await defaults()
    const bank = await createAccount({ name: '銀行', type: 'bank' })
    const tx = await createTransaction({
      type: 'expense',
      date: '2026-12-13',
      amount: 100,
      accountId: cash.id,
      categoryId: food.id,
    })
    await archiveCategory(food.id)
    await archiveAccount(cash.id)
    const edited = await updateTransaction(tx.id, {
      type: 'expense',
      date: '2026-12-12',
      amount: 150,
      accountId: cash.id,
      categoryId: food.id,
    })
    expect(edited).toMatchObject({ amount: 150, createdAt: tx.createdAt })
    expect(edited.updatedAt).toBeGreaterThan(tx.updatedAt)
    await expect(
      updateTransaction(tx.id, {
        type: 'expense',
        date: '2026-12-12',
        amount: 150,
        accountId: cash.id,
        categoryId: transport.id,
      }),
    ).resolves.toMatchObject({ categoryId: transport.id })
    const transfer = await updateTransaction(tx.id, {
      type: 'transfer',
      date: '2026-12-12',
      amount: 150,
      accountId: bank.id,
      toAccountId: cash.id,
    })
    expect(transfer).toMatchObject({ type: 'transfer', categoryId: null })
    await expect(
      updateTransaction('nope', {
        type: 'transfer',
        date: '2026-12-12',
        amount: 1,
        accountId: bank.id,
        toAccountId: cash.id,
      }),
    ).rejects.toSatisfy((e) => isDataError(e, 'NOT_FOUND'))
  })

  it('軟刪除與復原', async () => {
    const { cash, food } = await defaults()
    const tx = await createTransaction({
      type: 'expense',
      date: '2026-12-13',
      amount: 100,
      accountId: cash.id,
      categoryId: food.id,
    })
    await deleteTransaction(tx.id)
    expect(await listTransactions()).toHaveLength(0)
    expect(await listTransactions({ includeDeleted: true })).toHaveLength(1)
    expect((await getTransaction(tx.id))?.deletedAt).not.toBeNull()
    await deleteTransaction(tx.id)
    await restoreTransaction(tx.id)
    expect(await listTransactions()).toHaveLength(1)
    await expect(deleteTransaction('nope')).rejects.toSatisfy((e) =>
      isDataError(e, 'NOT_FOUND'),
    )
  })

  it('篩選：月份、期間、類型、分類、帳戶、備註、筆數', async () => {
    const { cash, food, transport, salary } = await defaults()
    const bank = await createAccount({ name: '銀行', type: 'bank' })
    const add = (
      date: string,
      categoryId: string,
      note = '',
      type: 'expense' | 'income' = 'expense',
      accountId = cash.id,
    ) =>
      createTransaction({ type, date, amount: 10, accountId, categoryId, note })
    await add('2026-11-30', food.id, '月底晚餐')
    await add('2026-12-01', food.id, 'Lunch 午餐')
    await add('2026-12-15', transport.id, '捷運')
    await add('2026-12-31', salary.id, '', 'income', bank.id)
    await add('2027-01-01', food.id, '新年')
    await createTransaction({
      type: 'transfer',
      date: '2026-12-20',
      amount: 5,
      accountId: bank.id,
      toAccountId: cash.id,
    })
    const count = async (f: Parameters<typeof listTransactions>[0]) =>
      (await listTransactions(f)).length

    expect(await count({ month: '2026-12' })).toBe(4)
    expect(await count({ from: '2026-12-15' })).toBe(4)
    expect(await count({ to: '2026-12-01' })).toBe(2)
    expect(await count({ month: '2026-12', from: '2026-12-10' })).toBe(3)
    expect(await count({ from: '2027-01-01', to: '2026-01-01' })).toBe(0)
    expect(await count({ types: ['transfer'] })).toBe(1)
    expect(await count({ categoryIds: [food.id] })).toBe(3)
    expect(await count({ accountIds: [bank.id] })).toBe(2)
    expect(await count({ accountIds: [cash.id], types: ['transfer'] })).toBe(1)
    expect(await count({ search: 'lunch' })).toBe(1)
    expect(await count({ search: '  ' })).toBe(6)
    expect(await count({ limit: 2 })).toBe(2)
    expect((await listTransactions({ limit: 1 }))[0].date).toBe('2027-01-01')
  })
})
