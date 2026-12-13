import {
  isValidDateString,
  today,
  type Account,
  type Category,
  type CurrencyCode,
  type DateString,
  type Id,
  type NewTransactionInput,
  type Transaction,
  type TransactionType,
} from '../../data'
import { evaluateExpression, expressionFromMinor } from './amountExpression'

/** 記帳表單的編輯中狀態 */
export interface EntryDraft {
  type: TransactionType
  /** 金額鍵盤算式，例如 '120+35' */
  expr: string
  /** 支出／收入的帳戶，或轉帳的轉出帳戶 */
  accountId: Id | null
  /** 轉帳的轉入帳戶 */
  toAccountId: Id | null
  /** 支出與收入各自記住選到的分類，切換類型時不會互相覆蓋 */
  expenseCategoryId: Id | null
  incomeCategoryId: Id | null
  date: DateString
  note: string
}

export type EntryErrorCode =
  | 'AMOUNT_REQUIRED'
  | 'AMOUNT_NOT_POSITIVE'
  | 'ACCOUNT_REQUIRED'
  | 'CATEGORY_REQUIRED'
  | 'TO_ACCOUNT_REQUIRED'
  | 'SAME_ACCOUNT'
  | 'INVALID_DATE'

export const ENTRY_ERROR_MESSAGES: Record<EntryErrorCode, string> = {
  AMOUNT_REQUIRED: '請輸入金額',
  AMOUNT_NOT_POSITIVE: '金額必須大於 0',
  ACCOUNT_REQUIRED: '請選擇帳戶',
  CATEGORY_REQUIRED: '請選擇分類',
  TO_ACCOUNT_REQUIRED: '請選擇轉入帳戶',
  SAME_ACCOUNT: '轉出與轉入不能是同一個帳戶',
  INVALID_DATE: '日期格式不正確',
}

export type BuildResult =
  | { ok: true; input: NewTransactionInput }
  | { ok: false; error: EntryErrorCode }

/** 最近使用的分類排前面，最多幾個 */
export const RECENT_CATEGORY_LIMIT = 4

/** 依最近交易（新到舊）算出各類型最近用過的分類 id，不重複 */
export function recentCategoryIds(
  recent: readonly Transaction[],
  type: 'expense' | 'income',
): Id[] {
  const ids: Id[] = []
  for (const tx of recent) {
    if (tx.type !== type || ids.includes(tx.categoryId)) continue
    ids.push(tx.categoryId)
  }
  return ids
}

/**
 * 分類格的顯示順序：最近使用（最多 RECENT_CATEGORY_LIMIT 個）在前，其餘依原本排序。
 * categories 應已依 order 排序並只含可選的分類。
 */
export function orderCategoriesByRecent(
  categories: readonly Category[],
  recentIds: readonly Id[],
): Category[] {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const head = recentIds
    .map((id) => byId.get(id))
    .filter((c): c is Category => c !== undefined)
    .slice(0, RECENT_CATEGORY_LIMIT)
  const headIds = new Set(head.map((c) => c.id))
  return [...head, ...categories.filter((c) => !headIds.has(c.id))]
}

/** 最近一筆交易用的帳戶；沒有交易時用第一個帳戶 */
function defaultAccountId(
  accounts: readonly Account[],
  recent: readonly Transaction[],
): Id | null {
  const usable = new Set(accounts.map((a) => a.id))
  const last = recent.find((tx) => usable.has(tx.accountId))
  return last?.accountId ?? accounts[0]?.id ?? null
}

function defaultCategoryId(
  categories: readonly Category[],
  recent: readonly Transaction[],
  kind: 'expense' | 'income',
): Id | null {
  const ofKind = categories.filter((c) => c.kind === kind)
  const ordered = orderCategoriesByRecent(
    ofKind,
    recentCategoryIds(recent, kind),
  )
  return ordered[0]?.id ?? null
}

export interface DraftContext {
  /** 可選的帳戶（未封存，依 order 排序） */
  accounts: readonly Account[]
  /** 可選的分類（未封存，依 order 排序） */
  categories: readonly Category[]
  /** 最近的交易，新到舊 */
  recent: readonly Transaction[]
}

/**
 * 新增時的預設值：支出、今天、最近用過的帳戶與分類，
 * 讓使用者只要按「記一筆 → 金額 → 儲存」三下就能記一筆支出。
 */
export function createDraft(
  ctx: DraftContext,
  now: Date = new Date(),
): EntryDraft {
  const accountId = defaultAccountId(ctx.accounts, ctx.recent)
  return {
    type: 'expense',
    expr: '',
    accountId,
    toAccountId: ctx.accounts.find((a) => a.id !== accountId)?.id ?? null,
    expenseCategoryId: defaultCategoryId(ctx.categories, ctx.recent, 'expense'),
    incomeCategoryId: defaultCategoryId(ctx.categories, ctx.recent, 'income'),
    date: today(now),
    note: '',
  }
}

/** 編輯既有交易時的初始值 */
export function draftFromTransaction(
  tx: Transaction,
  ctx: DraftContext,
): EntryDraft {
  const base = createDraft(ctx)
  const expr = expressionFromMinor(tx.amount, tx.currency)
  if (tx.type === 'transfer') {
    return {
      ...base,
      type: 'transfer',
      expr,
      accountId: tx.accountId,
      toAccountId: tx.toAccountId,
      date: tx.date,
      note: tx.note,
    }
  }
  return {
    ...base,
    type: tx.type,
    expr,
    accountId: tx.accountId,
    toAccountId: ctx.accounts.find((a) => a.id !== tx.accountId)?.id ?? null,
    expenseCategoryId:
      tx.type === 'expense' ? tx.categoryId : base.expenseCategoryId,
    incomeCategoryId:
      tx.type === 'income' ? tx.categoryId : base.incomeCategoryId,
    date: tx.date,
    note: tx.note,
  }
}

/** 目前類型選到的分類 */
export function selectedCategoryId(draft: EntryDraft): Id | null {
  if (draft.type === 'expense') return draft.expenseCategoryId
  if (draft.type === 'income') return draft.incomeCategoryId
  return null
}

/** 驗證並轉成資料層的輸入；currency 為帳戶幣別 */
export function buildTransactionInput(
  draft: EntryDraft,
  currency: CurrencyCode,
): BuildResult {
  if (draft.expr.replace(/[+-.]/g, '') === '') {
    return { ok: false, error: 'AMOUNT_REQUIRED' }
  }
  const amount = evaluateExpression(draft.expr, currency)
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return { ok: false, error: 'AMOUNT_NOT_POSITIVE' }
  }
  if (!isValidDateString(draft.date))
    return { ok: false, error: 'INVALID_DATE' }
  if (!draft.accountId) return { ok: false, error: 'ACCOUNT_REQUIRED' }
  const note = draft.note.trim()

  if (draft.type === 'transfer') {
    if (!draft.toAccountId) return { ok: false, error: 'TO_ACCOUNT_REQUIRED' }
    if (draft.toAccountId === draft.accountId) {
      return { ok: false, error: 'SAME_ACCOUNT' }
    }
    return {
      ok: true,
      input: {
        type: 'transfer',
        date: draft.date,
        amount,
        accountId: draft.accountId,
        toAccountId: draft.toAccountId,
        note,
      },
    }
  }

  const categoryId = selectedCategoryId(draft)
  if (!categoryId) return { ok: false, error: 'CATEGORY_REQUIRED' }
  return {
    ok: true,
    input: {
      type: draft.type,
      date: draft.date,
      amount,
      accountId: draft.accountId,
      categoryId,
      note,
    },
  }
}
