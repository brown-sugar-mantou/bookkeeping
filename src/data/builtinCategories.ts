import type { CategoryColor, CategoryKind } from './types'

export interface BuiltinCategory {
  /** 穩定代號，存在 Category.builtinKey */
  key: string
  name: string
  kind: CategoryKind
  icon: string
  color: CategoryColor
}

/** 首次開啟時建立的內建分類，順序即預設排序 */
export const BUILTIN_CATEGORIES: readonly BuiltinCategory[] = [
  { key: 'food', name: '餐飲', kind: 'expense', icon: '🍜', color: 'orange' },
  { key: 'drinks', name: '飲料', kind: 'expense', icon: '🧋', color: 'amber' },
  {
    key: 'groceries',
    name: '日用品',
    kind: 'expense',
    icon: '🧻',
    color: 'lime',
  },
  {
    key: 'transport',
    name: '交通',
    kind: 'expense',
    icon: '🚇',
    color: 'blue',
  },
  { key: 'shopping', name: '購物', kind: 'expense', icon: '🛍️', color: 'pink' },
  {
    key: 'entertainment',
    name: '娛樂',
    kind: 'expense',
    icon: '🎮',
    color: 'purple',
  },
  { key: 'housing', name: '居住', kind: 'expense', icon: '🏠', color: 'brown' },
  {
    key: 'utilities',
    name: '水電瓦斯',
    kind: 'expense',
    icon: '💡',
    color: 'yellow',
  },
  {
    key: 'phone',
    name: '電信網路',
    kind: 'expense',
    icon: '📱',
    color: 'cyan',
  },
  { key: 'medical', name: '醫療', kind: 'expense', icon: '💊', color: 'red' },
  {
    key: 'education',
    name: '學習',
    kind: 'expense',
    icon: '📚',
    color: 'indigo',
  },
  { key: 'social', name: '社交', kind: 'expense', icon: '🎁', color: 'pink' },
  { key: 'travel', name: '旅遊', kind: 'expense', icon: '✈️', color: 'teal' },
  {
    key: 'insurance',
    name: '保險',
    kind: 'expense',
    icon: '🛡️',
    color: 'green',
  },
  {
    key: 'other-expense',
    name: '其他支出',
    kind: 'expense',
    icon: '📦',
    color: 'gray',
  },
  { key: 'salary', name: '薪資', kind: 'income', icon: '💼', color: 'green' },
  { key: 'bonus', name: '獎金', kind: 'income', icon: '🧧', color: 'red' },
  {
    key: 'investment',
    name: '投資',
    kind: 'income',
    icon: '📈',
    color: 'teal',
  },
  {
    key: 'side-income',
    name: '副業',
    kind: 'income',
    icon: '🛠️',
    color: 'blue',
  },
  {
    key: 'other-income',
    name: '其他收入',
    kind: 'income',
    icon: '💰',
    color: 'gray',
  },
]

/** 首次開啟時建立的帳戶名稱 */
export const DEFAULT_ACCOUNT_NAME = '現金'
