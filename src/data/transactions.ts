import { isValidDateString, monthRange } from './dates'
import { db, isLive, newId, now } from './db'
import { DataError } from './errors'
import { isValidAmount } from './money'
import type {
  Account,
  Id,
  NewTransactionInput,
  Transaction,
  TransactionFilter,
} from './types'

/** 排序：date 新到舊，同日再依 createdAt 新到舊 */
export function compareTransactions(a: Transaction, b: Transaction): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1
  return b.createdAt - a.createdAt
}

/** filter 轉成日期區間（含頭尾）；無限制的一端為 undefined */
function dateBounds(filter: TransactionFilter): {
  from?: string
  to?: string
} {
  let { from, to } = filter
  if (filter.month) {
    const range = monthRange(filter.month)
    from = from && from > range.start ? from : range.start
    to = to && to < range.end ? to : range.end
  }
  return { from, to }
}

/**
 * 依條件查詢交易，排序：date 新到舊，同日再依 createdAt 新到舊。
 */
export async function listTransactions(
  filter: TransactionFilter = {},
): Promise<Transaction[]> {
  const { from, to } = dateBounds(filter)
  if (from && to && from > to) return []
  const collection =
    from && to
      ? db.transactions.where('date').between(from, to, true, true)
      : from
        ? db.transactions.where('date').aboveOrEqual(from)
        : to
          ? db.transactions.where('date').belowOrEqual(to)
          : db.transactions.toCollection()

  const types = filter.types ? new Set(filter.types) : null
  const categoryIds = filter.categoryIds ? new Set(filter.categoryIds) : null
  const accountIds = filter.accountIds ? new Set(filter.accountIds) : null
  const search = filter.search?.trim().toLocaleLowerCase()

  const rows = await collection
    .filter(
      (tx) =>
        (filter.includeDeleted || isLive(tx)) &&
        (!types || types.has(tx.type)) &&
        (!categoryIds ||
          (tx.categoryId !== null && categoryIds.has(tx.categoryId))) &&
        (!accountIds ||
          accountIds.has(tx.accountId) ||
          (tx.toAccountId !== null && accountIds.has(tx.toAccountId))) &&
        (!search || tx.note.toLocaleLowerCase().includes(search)),
    )
    .toArray()
  rows.sort(compareTransactions)
  return filter.limit !== undefined ? rows.slice(0, filter.limit) : rows
}

/** 含已軟刪除的交易 */
export async function getTransaction(id: Id): Promise<Transaction | undefined> {
  return db.transactions.get(id)
}

async function loadAccount(id: Id, allowArchived: boolean): Promise<Account> {
  const account = await db.accounts.get(id)
  if (!account || !isLive(account)) {
    throw new DataError('NOT_FOUND', `找不到帳戶 ${id}`)
  }
  if (account.archived && !allowArchived) {
    throw new DataError('ARCHIVED', `帳戶「${account.name}」已封存`)
  }
  return account
}

/** 驗證輸入並組成交易內容（不含 id 與時間欄位） */
async function buildTransaction(
  input: NewTransactionInput,
  previous?: Transaction,
): Promise<Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>> {
  if (!isValidAmount(input.amount)) {
    throw new DataError('INVALID_AMOUNT', '金額必須大於 0')
  }
  if (!isValidDateString(input.date)) {
    throw new DataError('INVALID_DATE', `日期格式錯誤：${input.date}`)
  }
  // 編輯時允許沿用原本已封存的帳戶或分類
  const keep = (id: Id) =>
    previous !== undefined &&
    (previous.accountId === id ||
      previous.toAccountId === id ||
      previous.categoryId === id)

  const account = await loadAccount(input.accountId, keep(input.accountId))
  const note = (input.note ?? '').trim()
  const currency = input.currency ?? account.currency

  if (input.type === 'transfer') {
    if (input.toAccountId === input.accountId) {
      throw new DataError('SAME_ACCOUNT', '轉出與轉入帳戶不可相同')
    }
    await loadAccount(input.toAccountId, keep(input.toAccountId))
    return {
      type: 'transfer',
      date: input.date,
      amount: input.amount,
      currency,
      note,
      accountId: input.accountId,
      toAccountId: input.toAccountId,
      categoryId: null,
    }
  }

  const category = await db.categories.get(input.categoryId)
  if (!category || !isLive(category)) {
    throw new DataError('NOT_FOUND', `找不到分類 ${input.categoryId}`)
  }
  if (category.kind !== input.type) {
    throw new DataError(
      'CATEGORY_KIND_MISMATCH',
      `「${category.name}」不是${input.type === 'expense' ? '支出' : '收入'}分類`,
    )
  }
  if (category.archived && !keep(category.id)) {
    throw new DataError('ARCHIVED', `分類「${category.name}」已封存`)
  }
  return {
    type: input.type,
    date: input.date,
    amount: input.amount,
    currency,
    note,
    accountId: input.accountId,
    categoryId: input.categoryId,
    toAccountId: null,
  }
}

const txTables = () => [db.transactions, db.accounts, db.categories]

/**
 * 新增交易。驗證失敗丟 DataError：
 * - INVALID_AMOUNT：amount 不是正整數
 * - INVALID_DATE：date 不是合法 'YYYY-MM-DD'
 * - SAME_ACCOUNT：轉帳的來源與目標相同
 * - CATEGORY_KIND_MISMATCH：支出選了收入分類，或相反
 * - NOT_FOUND：帳戶或分類不存在
 * - ARCHIVED：帳戶或分類已封存
 */
export async function createTransaction(
  input: NewTransactionInput,
): Promise<Transaction> {
  return db.transaction('rw', txTables(), async () => {
    const body = await buildTransaction(input)
    const t = now()
    const tx = {
      ...body,
      id: newId(),
      createdAt: t,
      updatedAt: t,
      deletedAt: null,
    } as Transaction
    await db.transactions.add(tx)
    return tx
  })
}

/**
 * 以新的完整內容取代交易（可改類型）。驗證同 createTransaction，
 * 但允許沿用原本已封存的帳戶或分類。
 */
export async function updateTransaction(
  id: Id,
  input: NewTransactionInput,
): Promise<Transaction> {
  return db.transaction('rw', txTables(), async () => {
    const previous = await db.transactions.get(id)
    if (!previous || !isLive(previous)) {
      throw new DataError('NOT_FOUND', `找不到交易 ${id}`)
    }
    const body = await buildTransaction(input, previous)
    const tx = {
      ...body,
      id,
      createdAt: previous.createdAt,
      updatedAt: now(),
      deletedAt: null,
    } as Transaction
    await db.transactions.put(tx)
    return tx
  })
}

async function setDeleted(id: Id, deleted: boolean): Promise<void> {
  await db.transaction('rw', db.transactions, async () => {
    const tx = await db.transactions.get(id)
    if (!tx) throw new DataError('NOT_FOUND', `找不到交易 ${id}`)
    if (isLive(tx) !== deleted) return
    const t = now()
    await db.transactions.put({
      ...tx,
      deletedAt: deleted ? t : null,
      updatedAt: t,
    })
  })
}

/** 軟刪除，可用 restoreTransaction 復原 */
export async function deleteTransaction(id: Id): Promise<void> {
  await setDeleted(id, true)
}

export async function restoreTransaction(id: Id): Promise<void> {
  await setDeleted(id, false)
}
