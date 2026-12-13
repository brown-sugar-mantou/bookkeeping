import type { AccountType, CategoryKind } from '../../data'

/* 帳戶類型名稱、預設圖示，以及圖示選擇器的候選 emoji。 */

export const ACCOUNT_TYPES: readonly AccountType[] = [
  'cash',
  'bank',
  'credit',
  'ewallet',
]

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: '現金',
  bank: '銀行',
  credit: '信用卡',
  ewallet: '電子支付',
}

export const ACCOUNT_TYPE_ICONS: Record<AccountType, string> = {
  cash: '💵',
  bank: '🏦',
  credit: '💳',
  ewallet: '📲',
}

export const ACCOUNT_ICON_OPTIONS: readonly string[] = [
  '💵',
  '🏦',
  '💳',
  '📲',
  '👛',
  '🐷',
  '💰',
  '🪙',
  '📈',
  '🏠',
  '🚗',
  '🎓',
]

export const CATEGORY_ICON_OPTIONS: readonly string[] = [
  '🍜',
  '🍱',
  '🍔',
  '☕',
  '🧋',
  '🍺',
  '🧻',
  '🛒',
  '🚇',
  '🚕',
  '⛽',
  '🅿️',
  '🛍️',
  '👕',
  '💄',
  '🎮',
  '🎬',
  '🎵',
  '🏠',
  '💡',
  '📱',
  '💊',
  '🏥',
  '📚',
  '🎁',
  '✈️',
  '🏨',
  '🛡️',
  '🐶',
  '👶',
  '💇',
  '🏋️',
  '💼',
  '🧧',
  '📈',
  '🛠️',
  '💰',
  '📦',
]

export const KIND_LABELS: Record<CategoryKind, string> = {
  expense: '支出',
  income: '收入',
}
