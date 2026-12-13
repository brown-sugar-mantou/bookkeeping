import { fromMinorUnits } from '../../data'
import type { Account, Category, Id, Transaction } from '../../data'

/*
 * CSV 匯出：給人看或做試算表用，不是備份（還原請用 JSON 備份檔）。
 * UTF-8 加 BOM、CRLF 換行，Excel 與 Numbers 開啟中文不會亂碼。
 */

const BOM = '﻿'

export const CSV_HEADERS = [
  '日期',
  '類型',
  '金額',
  '幣別',
  '分類',
  '帳戶',
  '轉入帳戶',
  '備註',
] as const

const TYPE_LABELS: Record<Transaction['type'], string> = {
  expense: '支出',
  income: '收入',
  transfer: '轉帳',
}

export function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

/** 使用者輸入的文字若以 = + - @ 開頭會被試算表當成公式，前面加 ' 避免（CSV injection） */
export function neutralizeFormula(text: string): string {
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
}

function formatAmount(tx: Transaction): string {
  const value = fromMinorUnits(tx.amount, tx.currency)
  // 支出以負數呈現，方便在試算表直接加總
  return String(tx.type === 'expense' ? -value : value)
}

export function buildTransactionsCsv(
  transactions: readonly Transaction[],
  accounts: readonly Account[],
  categories: readonly Category[],
): string {
  const accountNames = new Map<Id, string>(accounts.map((a) => [a.id, a.name]))
  const categoryNames = new Map<Id, string>(
    categories.map((c) => [c.id, c.name]),
  )
  const sorted = [...transactions]
    .filter((tx) => tx.deletedAt === null)
    .sort((a, b) =>
      a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1,
    )

  const rows: string[][] = [[...CSV_HEADERS]]
  for (const tx of sorted) {
    rows.push([
      tx.date,
      TYPE_LABELS[tx.type],
      formatAmount(tx),
      tx.currency,
      ...[
        tx.categoryId ? (categoryNames.get(tx.categoryId) ?? '') : '',
        accountNames.get(tx.accountId) ?? '',
        tx.toAccountId ? (accountNames.get(tx.toAccountId) ?? '') : '',
        tx.note,
      ].map(neutralizeFormula),
    ])
  }
  return BOM + rows.map((r) => r.map(escapeCsvField).join(',')).join('\r\n')
}
