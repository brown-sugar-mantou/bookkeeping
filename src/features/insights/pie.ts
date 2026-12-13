import type { CategoryTotal, Id } from '../../data'

/** 圓餅圖最多幾塊；超過時保留前 MAX_SLICES − 1 名，其餘合併為「其他」 */
export const MAX_SLICES = 6

export const OTHER_SLICE_ID = '__other__'

export interface PieSlice {
  /** 分類 id；合併後的「其他」為 OTHER_SLICE_ID */
  id: Id
  total: number
  count: number
  /** 被合併進「其他」的分類 id；一般分類為空陣列 */
  mergedIds: Id[]
}

/**
 * 把分類加總轉成圓餅圖資料：依金額大到小，超過 maxSlices 類時合併尾端為「其他」。
 */
export function toPieSlices(
  totals: readonly CategoryTotal[],
  maxSlices = MAX_SLICES,
): PieSlice[] {
  const sorted = [...totals]
    .filter((t) => t.total > 0)
    .sort((a, b) => b.total - a.total)
  const toSlice = (t: CategoryTotal): PieSlice => ({
    id: t.categoryId,
    total: t.total,
    count: t.count,
    mergedIds: [],
  })
  if (sorted.length <= maxSlices) return sorted.map(toSlice)
  const head = sorted.slice(0, maxSlices - 1).map(toSlice)
  const rest = sorted.slice(maxSlices - 1)
  head.push({
    id: OTHER_SLICE_ID,
    total: rest.reduce((sum, t) => sum + t.total, 0),
    count: rest.reduce((sum, t) => sum + t.count, 0),
    mergedIds: rest.map((t) => t.categoryId),
  })
  return head
}

/** 佔比（0–100，四捨五入到整數）；總額為 0 時回傳 0 */
export function percentOf(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0
}
