import { useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { cx } from '../../ui'
import { moveItem, sameOrder, targetIndex } from './reorder'

interface SortableListProps<T extends { id: string }> {
  items: readonly T[]
  /** 螢幕閱讀器用的列表名稱 */
  label: string
  /** 拖曳把手的名稱用，例如帳戶名稱 */
  getName: (item: T) => string
  renderItem: (item: T) => ReactNode
  /** 放開後以新順序的 id 呼叫 */
  onReorder: (orderedIds: string[]) => Promise<void> | void
}

interface DragState {
  id: string
  from: number
  startY: number
  centers: number[]
  dy: number
}

/**
 * 可拖曳排序的列表：按住右側把手上下拖（觸控與滑鼠皆可），
 * 或聚焦把手後用 ↑／↓ 鍵移動。
 */
export function SortableList<T extends { id: string }>({
  items,
  label,
  getName,
  renderItem,
  onReorder,
}: SortableListProps<T>) {
  const rowRefs = useRef(new Map<string, HTMLLIElement>())
  const [drag, setDrag] = useState<DragState | null>(null)
  // 放開後到資料層更新前，先顯示新順序，避免閃回舊順序
  const [pending, setPending] = useState<{
    base: string[]
    ids: string[]
  } | null>(null)

  const baseIds = items.map((item) => item.id)
  let ids = pending && sameOrder(pending.base, baseIds) ? pending.ids : baseIds
  if (drag) {
    ids = moveItem(
      baseIds,
      drag.from,
      targetIndex(drag.centers, drag.from, drag.dy),
    )
  }
  const byId = new Map(items.map((item) => [item.id, item]))

  function commit(next: string[]) {
    if (sameOrder(next, baseIds)) return
    setPending({ base: baseIds, ids: next })
    Promise.resolve(onReorder(next)).catch(() => setPending(null))
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>, id: string) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const centers = baseIds.map((rowId) => {
      const rect = rowRefs.current.get(rowId)?.getBoundingClientRect()
      return rect ? rect.top + rect.height / 2 : 0
    })
    setDrag({
      id,
      from: baseIds.indexOf(id),
      startY: event.clientY,
      centers,
      dy: 0,
    })
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (!drag) return
    setDrag({ ...drag, dy: event.clientY - drag.startY })
  }

  function onPointerUp() {
    if (!drag) return
    const next = moveItem(
      baseIds,
      drag.from,
      targetIndex(drag.centers, drag.from, drag.dy),
    )
    setDrag(null)
    commit(next)
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, id: string) {
    const delta =
      event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
    if (delta === 0) return
    event.preventDefault()
    const from = ids.indexOf(id)
    const to = from + delta
    if (to < 0 || to >= ids.length) return
    commit(moveItem(ids, from, to))
  }

  return (
    <ul aria-label={label} className="overflow-hidden rounded-card bg-surface">
      {ids.map((id) => {
        const item = byId.get(id)
        if (!item) return null
        const dragging = drag?.id === id
        return (
          <li
            key={id}
            ref={(el) => {
              if (el) rowRefs.current.set(id, el)
              else rowRefs.current.delete(id)
            }}
            className={cx(
              'group/row flex items-center',
              dragging && 'relative z-10 bg-fill shadow-lg',
            )}
          >
            <div className="min-w-0 flex-1">{renderItem(item)}</div>
            <button
              type="button"
              aria-label={`調整「${getName(item)}」的順序`}
              title="拖曳或用 ↑↓ 鍵調整順序"
              onPointerDown={(event) => onPointerDown(event, id)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => setDrag(null)}
              onKeyDown={(event) => onKeyDown(event, id)}
              className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center text-muted select-none focus-visible:outline-2 focus-visible:outline-brand active:cursor-grabbing"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="currentColor"
              >
                <rect x="2" y="4" width="14" height="1.6" rx="0.8" />
                <rect x="2" y="8.2" width="14" height="1.6" rx="0.8" />
                <rect x="2" y="12.4" width="14" height="1.6" rx="0.8" />
              </svg>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
