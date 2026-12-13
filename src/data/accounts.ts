import { notImplemented } from './notImplemented'
import type {
  Account,
  AccountPatch,
  DateString,
  Id,
  MinorUnits,
  NewAccountInput,
} from './types'

export interface ListAccountsOptions {
  /** 預設 false */
  includeArchived?: boolean
}

/** 依 order 排序；不含軟刪除 */
export async function listAccounts(
  options: ListAccountsOptions = {},
): Promise<Account[]> {
  notImplemented(options)
}

export async function getAccount(id: Id): Promise<Account | undefined> {
  notImplemented(id)
}

/** 新帳戶排在最後。名稱空白丟 DataError('INVALID_NAME') */
export async function createAccount(input: NewAccountInput): Promise<Account> {
  notImplemented(input)
}

/** 不可改幣別（MVP）；找不到丟 DataError('NOT_FOUND') */
export async function updateAccount(
  id: Id,
  patch: AccountPatch,
): Promise<Account> {
  notImplemented(id, patch)
}

/**
 * 封存帳戶：不再出現在記帳選單，舊交易照常顯示。
 * 若是最後一個未封存帳戶，丟 DataError('LAST_ACCOUNT')。
 */
export async function archiveAccount(id: Id): Promise<void> {
  notImplemented(id)
}

export async function unarchiveAccount(id: Id): Promise<void> {
  notImplemented(id)
}

/** 依傳入的 id 順序重寫 order（拖曳排序後呼叫） */
export async function reorderAccounts(orderedIds: Id[]): Promise<void> {
  notImplemented(orderedIds)
}

/**
 * 帳戶餘額 = 初始餘額 + 收入 − 支出 − 轉出 + 轉入（不含軟刪除的交易）。
 * asOf 指定時只算到該日（含）。
 */
export async function getAccountBalance(
  id: Id,
  asOf?: DateString,
): Promise<MinorUnits> {
  notImplemented(id, asOf)
}

/** 所有帳戶（含封存）的目前餘額，key 為帳戶 id */
export async function getAccountBalances(): Promise<Record<Id, MinorUnits>> {
  notImplemented()
}
