/** 把 index from 的項目移到 index to，回傳新陣列 */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/**
 * 拖曳時算出目標位置：被拖的列中心點移動 dy 後，
 * 排在它前面的其他列（以拖曳開始時的中心點計）有幾個。
 */
export function targetIndex(
  centers: readonly number[],
  from: number,
  dy: number,
): number {
  const center = centers[from] + dy
  let index = 0
  centers.forEach((c, i) => {
    if (i !== from && c < center) index += 1
  })
  return index
}

export function sameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i])
}
