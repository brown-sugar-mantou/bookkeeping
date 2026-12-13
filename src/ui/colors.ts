import type { CategoryColor } from '../data/types'

/** 分類／帳戶可選的顏色，依色相排序（給 T6 的顏色選擇器使用）。 */
export const CATEGORY_COLORS: readonly { key: CategoryColor; label: string }[] =
  [
    { key: 'red', label: '紅' },
    { key: 'orange', label: '橘' },
    { key: 'amber', label: '琥珀' },
    { key: 'yellow', label: '黃' },
    { key: 'lime', label: '萊姆' },
    { key: 'green', label: '綠' },
    { key: 'teal', label: '青綠' },
    { key: 'cyan', label: '青' },
    { key: 'blue', label: '藍' },
    { key: 'indigo', label: '靛' },
    { key: 'purple', label: '紫' },
    { key: 'pink', label: '粉紅' },
    { key: 'brown', label: '棕' },
    { key: 'gray', label: '灰' },
  ]

const KEYS = new Set<string>(CATEGORY_COLORS.map((c) => c.key))

/**
 * 色名 → CSS 顏色（會自動跟著淺色／深色切換）。
 * 可直接用在 style 或 Recharts 的 fill；未知色名回傳灰色。
 */
export function categoryColor(color: string | null | undefined): string {
  return `var(--cat-${color && KEYS.has(color) ? color : 'gray'})`
}
