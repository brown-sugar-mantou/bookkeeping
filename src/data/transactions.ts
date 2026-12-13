import { notImplemented } from './notImplemented'
import type {
  Id,
  NewTransactionInput,
  Transaction,
  TransactionFilter,
} from './types'

/**
 * 依條件查詢交易，排序：date 新到舊，同日再依 createdAt 新到舊。
 */
export async function listTransactions(
  filter: TransactionFilter = {},
): Promise<Transaction[]> {
  notImplemented(filter)
}

/** 含已軟刪除的交易 */
export async function getTransaction(id: Id): Promise<Transaction | undefined> {
  notImplemented(id)
}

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
  notImplemented(input)
}

/**
 * 以新的完整內容取代交易（可改類型）。驗證同 createTransaction，
 * 但允許沿用原本已封存的帳戶或分類。
 */
export async function updateTransaction(
  id: Id,
  input: NewTransactionInput,
): Promise<Transaction> {
  notImplemented(id, input)
}

/** 軟刪除，可用 restoreTransaction 復原 */
export async function deleteTransaction(id: Id): Promise<void> {
  notImplemented(id)
}

export async function restoreTransaction(id: Id): Promise<void> {
  notImplemented(id)
}
