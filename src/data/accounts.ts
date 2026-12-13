import { db, isLive, newId, now } from './db'
import { DataError } from './errors'
import type {
  Account,
  AccountPatch,
  DateString,
  Id,
  MinorUnits,
  NewAccountInput,
  Transaction,
} from './types'

export interface ListAccountsOptions {
  /** 預設 false */
  includeArchived?: boolean
}

/** 依 order 排序；不含軟刪除 */
export async function listAccounts(
  options: ListAccountsOptions = {},
): Promise<Account[]> {
  const rows = await db.accounts.orderBy('order').toArray()
  return rows.filter(
    (a) => isLive(a) && (options.includeArchived || !a.archived),
  )
}

export async function getAccount(id: Id): Promise<Account | undefined> {
  const row = await db.accounts.get(id)
  return row && isLive(row) ? row : undefined
}

async function requireAccount(id: Id): Promise<Account> {
  const row = await getAccount(id)
  if (!row) throw new DataError('NOT_FOUND', `找不到帳戶 ${id}`)
  return row
}

function cleanName(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) throw new DataError('INVALID_NAME', '名稱不可空白')
  return trimmed
}

function checkBalance(value: MinorUnits): MinorUnits {
  if (!Number.isSafeInteger(value)) {
    throw new DataError('INVALID_AMOUNT', '初始餘額必須是整數')
  }
  return value
}

/** 新帳戶排在最後。名稱空白丟 DataError('INVALID_NAME') */
export async function createAccount(input: NewAccountInput): Promise<Account> {
  const name = cleanName(input.name)
  const initialBalance = checkBalance(input.initialBalance ?? 0)
  return db.transaction('rw', db.accounts, async () => {
    const last = await db.accounts.orderBy('order').last()
    const t = now()
    const account: Account = {
      id: newId(),
      createdAt: t,
      updatedAt: t,
      deletedAt: null,
      name,
      type: input.type,
      currency: input.currency ?? 'TWD',
      initialBalance,
      icon: input.icon ?? null,
      color: input.color ?? null,
      order: last ? last.order + 1 : 0,
      archived: false,
    }
    await db.accounts.add(account)
    return account
  })
}

/** 不可改幣別（MVP）；找不到丟 DataError('NOT_FOUND') */
export async function updateAccount(
  id: Id,
  patch: AccountPatch,
): Promise<Account> {
  return db.transaction('rw', db.accounts, async () => {
    const current = await requireAccount(id)
    const next: Account = { ...current, updatedAt: now() }
    if (patch.name !== undefined) next.name = cleanName(patch.name)
    if (patch.type !== undefined) next.type = patch.type
    if (patch.initialBalance !== undefined) {
      next.initialBalance = checkBalance(patch.initialBalance)
    }
    if (patch.icon !== undefined) next.icon = patch.icon
    if (patch.color !== undefined) next.color = patch.color
    await db.accounts.put(next)
    return next
  })
}

/**
 * 封存帳戶：不再出現在記帳選單，舊交易照常顯示。
 * 若是最後一個未封存帳戶，丟 DataError('LAST_ACCOUNT')。
 */
export async function archiveAccount(id: Id): Promise<void> {
  await db.transaction('rw', db.accounts, async () => {
    const current = await requireAccount(id)
    if (current.archived) return
    const active = (await listAccounts()).filter((a) => a.id !== id)
    if (active.length === 0) {
      throw new DataError('LAST_ACCOUNT', '至少要保留一個帳戶')
    }
    await db.accounts.put({ ...current, archived: true, updatedAt: now() })
  })
}

export async function unarchiveAccount(id: Id): Promise<void> {
  await db.transaction('rw', db.accounts, async () => {
    const current = await requireAccount(id)
    if (!current.archived) return
    await db.accounts.put({ ...current, archived: false, updatedAt: now() })
  })
}

/** 依傳入的 id 順序重寫 order（拖曳排序後呼叫） */
export async function reorderAccounts(orderedIds: Id[]): Promise<void> {
  await db.transaction('rw', db.accounts, async () => {
    const t = now()
    for (const [index, id] of orderedIds.entries()) {
      const current = await requireAccount(id)
      if (current.order !== index) {
        await db.accounts.put({ ...current, order: index, updatedAt: t })
      }
    }
  })
}

/** 一筆交易對某帳戶餘額的影響 */
export function balanceEffect(tx: Transaction, accountId: Id): MinorUnits {
  switch (tx.type) {
    case 'income':
      return tx.accountId === accountId ? tx.amount : 0
    case 'expense':
      return tx.accountId === accountId ? -tx.amount : 0
    case 'transfer':
      return (
        (tx.toAccountId === accountId ? tx.amount : 0) -
        (tx.accountId === accountId ? tx.amount : 0)
      )
  }
}

/**
 * 帳戶餘額 = 初始餘額 + 收入 − 支出 − 轉出 + 轉入（不含軟刪除的交易）。
 * asOf 指定時只算到該日（含）。
 */
export async function getAccountBalance(
  id: Id,
  asOf?: DateString,
): Promise<MinorUnits> {
  const account = await requireAccount(id)
  const [out, incoming] = await Promise.all([
    db.transactions.where('accountId').equals(id).toArray(),
    db.transactions.where('toAccountId').equals(id).toArray(),
  ])
  let balance = account.initialBalance
  for (const tx of [...out, ...incoming.filter((t) => t.accountId !== id)]) {
    if (!isLive(tx) || (asOf !== undefined && tx.date > asOf)) continue
    balance += balanceEffect(tx, id)
  }
  return balance
}

/** 所有帳戶（含封存）的目前餘額，key 為帳戶 id */
export async function getAccountBalances(): Promise<Record<Id, MinorUnits>> {
  const [accounts, transactions] = await Promise.all([
    listAccounts({ includeArchived: true }),
    db.transactions.toArray(),
  ])
  const balances: Record<Id, MinorUnits> = {}
  for (const a of accounts) balances[a.id] = a.initialBalance
  for (const tx of transactions) {
    if (!isLive(tx)) continue
    if (tx.accountId in balances) {
      balances[tx.accountId] += balanceEffect(tx, tx.accountId)
    }
    if (tx.type === 'transfer' && tx.toAccountId in balances) {
      balances[tx.toAccountId] += tx.amount
    }
  }
  return balances
}
