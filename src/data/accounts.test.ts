import { describe, expect, it } from 'vitest'
import {
  archiveAccount,
  createAccount,
  getAccountBalance,
  getAccountBalances,
  listAccounts,
  reorderAccounts,
  unarchiveAccount,
  updateAccount,
} from './accounts'
import { isDataError } from './errors'
import { initDatabase } from './setup'
import { createTransaction, deleteTransaction } from './transactions'
import { defaults, useFreshDatabase } from './testUtils'

describe('accounts', () => {
  useFreshDatabase()

  it('首次開啟只建立一個現金帳戶，重複初始化不會重複建立', async () => {
    await initDatabase()
    const accounts = await listAccounts()
    expect(accounts).toHaveLength(1)
    expect(accounts[0]).toMatchObject({
      name: '現金',
      type: 'cash',
      currency: 'TWD',
      initialBalance: 0,
      archived: false,
    })
  })

  it('新增、編輯、排序', async () => {
    const bank = await createAccount({
      name: ' 銀行 ',
      type: 'bank',
      initialBalance: 1000,
    })
    expect(bank.name).toBe('銀行')
    expect(bank.order).toBe(1)
    await updateAccount(bank.id, { name: '郵局', initialBalance: 2000 })
    const { cash } = await defaults()
    await reorderAccounts([bank.id, cash.id])
    const names = (await listAccounts()).map((a) => a.name)
    expect(names).toEqual(['郵局', '現金'])
    await expect(createAccount({ name: '  ', type: 'cash' })).rejects.toSatisfy(
      (e) => isDataError(e, 'INVALID_NAME'),
    )
    await expect(updateAccount('nope', { name: 'x' })).rejects.toSatisfy((e) =>
      isDataError(e, 'NOT_FOUND'),
    )
  })

  it('封存後不在預設清單，至少保留一個未封存帳戶', async () => {
    const { cash } = await defaults()
    await expect(archiveAccount(cash.id)).rejects.toSatisfy((e) =>
      isDataError(e, 'LAST_ACCOUNT'),
    )
    const bank = await createAccount({ name: '銀行', type: 'bank' })
    await archiveAccount(cash.id)
    expect((await listAccounts()).map((a) => a.id)).toEqual([bank.id])
    expect(await listAccounts({ includeArchived: true })).toHaveLength(2)
    await expect(archiveAccount(bank.id)).rejects.toSatisfy((e) =>
      isDataError(e, 'LAST_ACCOUNT'),
    )
    await unarchiveAccount(cash.id)
    expect(await listAccounts()).toHaveLength(2)
  })

  it('餘額 = 初始 + 收入 − 支出 − 轉出 + 轉入，不含軟刪除', async () => {
    const { cash, food, salary } = await defaults()
    const card = await createAccount({
      name: '信用卡',
      type: 'credit',
      initialBalance: -500,
    })
    await updateAccount(cash.id, { initialBalance: 1000 })
    await createTransaction({
      type: 'income',
      date: '2026-12-01',
      amount: 300,
      accountId: cash.id,
      categoryId: salary.id,
    })
    await createTransaction({
      type: 'expense',
      date: '2026-12-02',
      amount: 120,
      accountId: cash.id,
      categoryId: food.id,
    })
    await createTransaction({
      type: 'transfer',
      date: '2026-12-03',
      amount: 500,
      accountId: cash.id,
      toAccountId: card.id,
    })
    const removed = await createTransaction({
      type: 'expense',
      date: '2026-12-03',
      amount: 999,
      accountId: cash.id,
      categoryId: food.id,
    })
    await deleteTransaction(removed.id)

    expect(await getAccountBalance(cash.id)).toBe(1000 + 300 - 120 - 500)
    expect(await getAccountBalance(card.id)).toBe(0)
    expect(await getAccountBalance(cash.id, '2026-12-01')).toBe(1300)
    expect(await getAccountBalances()).toEqual({
      [cash.id]: 680,
      [card.id]: 0,
    })
  })
})
