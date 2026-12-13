import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

/** jsdom 等量不到高度的環境，假設的可視高度 */
const FALLBACK_VIEWPORT = 800

export interface VirtualListProps<T> {
  items: readonly T[]
  /** 每列固定高度（px）；列表用固定高度換取 10,000 筆也能順暢捲動 */
  itemHeight: (item: T) => number
  itemKey: (item: T) => string
  renderItem: (item: T) => ReactNode
  /** 可視範圍上下多畫幾 px，快速捲動時不閃白 */
  overscan?: number
  className?: string
  /** 列表最後加的留白（例如讓最後一列不被提示條蓋住） */
  bottomPadding?: number
  'aria-label'?: string
}

/** 找出第一個底部超過 y 的列（offsets[i] 是第 i 列頂端） */
function findIndex(offsets: number[], y: number): number {
  let lo = 0
  let hi = offsets.length - 2
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (offsets[mid] <= y) lo = mid
    else hi = mid - 1
  }
  return Math.max(0, lo)
}

/**
 * 簡單的虛擬列表：只畫出可視範圍內的列，其他用總高度撐開。
 * 自己就是捲動容器，父層需給它高度（例如 flex-1 min-h-0）。
 */
export function VirtualList<T>({
  items,
  itemHeight,
  itemKey,
  renderItem,
  overscan = 400,
  className,
  bottomPadding = 0,
  'aria-label': ariaLabel,
}: VirtualListProps<T>) {
  const ref = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [viewport, setViewport] = useState(FALLBACK_VIEWPORT)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setViewport(el.clientHeight || FALLBACK_VIEWPORT)
    update()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const onScroll = useCallback(() => {
    if (ref.current) setScrollTop(ref.current.scrollTop)
  }, [])

  // offsets[i] = 第 i 列頂端；最後一個是總高度
  const offsets: number[] = new Array(items.length + 1)
  offsets[0] = 0
  for (let i = 0; i < items.length; i++) {
    offsets[i + 1] = offsets[i] + itemHeight(items[i])
  }
  const total = offsets[items.length]

  const start = findIndex(offsets, Math.max(0, scrollTop - overscan))
  const endY = scrollTop + viewport + overscan
  let end = start
  while (end < items.length && offsets[end] < endY) end++

  const visible: ReactNode[] = []
  for (let i = start; i < end; i++) {
    const item = items[i]
    visible.push(
      <div
        key={itemKey(item)}
        role="listitem"
        style={{
          position: 'absolute',
          top: offsets[i],
          left: 0,
          right: 0,
          height: offsets[i + 1] - offsets[i],
        }}
      >
        {renderItem(item)}
      </div>,
    )
  }

  return (
    <div
      ref={ref}
      onScroll={onScroll}
      className={className}
      style={{ overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}
    >
      <div
        role="list"
        aria-label={ariaLabel}
        style={{ position: 'relative', height: total + bottomPadding }}
      >
        {visible}
      </div>
    </div>
  )
}
