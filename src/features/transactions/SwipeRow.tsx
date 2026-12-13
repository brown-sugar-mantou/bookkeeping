import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { TrashIcon, cx } from '../../ui'

/** 左滑露出的刪除按鈕寬度 */
export const DELETE_WIDTH = 88
/** 移動超過這個距離才判斷方向 */
const SLOP = 8

export interface SwipeRowProps {
  /** 螢幕閱讀器用的名稱，例如「午餐 150 元」 */
  label: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 點一下（未滑動）時 */
  onTap: () => void
  onDelete: () => void
  children: ReactNode
}

/**
 * 可左滑刪除的列：滑一半露出「刪除」按鈕，一路滑到底直接刪除。
 * 垂直移動交給瀏覽器捲動（touch-action: pan-y）。
 */
export function SwipeRow({
  label,
  open,
  onOpenChange,
  onTap,
  onDelete,
  children,
}: SwipeRowProps) {
  const rowRef = useRef<HTMLDivElement>(null)
  const gesture = useRef<{
    id: number
    x: number
    y: number
    base: number
    dir: 'none' | 'h' | 'v'
  } | null>(null)
  const swiped = useRef(false)
  const [drag, setDrag] = useState<number | null>(null)

  const offset = drag ?? (open ? -DELETE_WIDTH : 0)

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      base: open ? -DELETE_WIDTH : 0,
      dir: 'none',
    }
    swiped.current = false
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (g.dir === 'none') {
      if (Math.abs(dx) > SLOP && Math.abs(dx) > Math.abs(dy)) {
        g.dir = 'h'
        swiped.current = true
        e.currentTarget.setPointerCapture?.(e.pointerId)
      } else if (Math.abs(dy) > SLOP) {
        g.dir = 'v'
      }
    }
    if (g.dir !== 'h') return
    const width = rowRef.current?.clientWidth || 375
    setDrag(Math.min(0, Math.max(-width, g.base + dx)))
  }

  function onPointerEnd(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    gesture.current = null
    if (g.dir !== 'h' || drag === null) {
      setDrag(null)
      return
    }
    const width = rowRef.current?.clientWidth || 375
    setDrag(null)
    if (e.type === 'pointerup' && drag < -width * 0.6) {
      onOpenChange(false)
      onDelete()
    } else {
      onOpenChange(drag < -DELETE_WIDTH / 2)
    }
  }

  return (
    <div ref={rowRef} className="relative h-full overflow-hidden bg-danger">
      <button
        type="button"
        aria-label={`刪除 ${label}`}
        tabIndex={open ? 0 : -1}
        onClick={() => {
          onOpenChange(false)
          onDelete()
        }}
        className="absolute inset-y-0 right-0 flex flex-col items-center justify-center gap-0.5 text-footnote font-semibold text-white"
        style={{ width: Math.max(DELETE_WIDTH, -offset) }}
      >
        <TrashIcon size={20} />
        刪除
      </button>
      <div
        data-testid="swipe-content"
        className={cx(
          'relative h-full bg-surface',
          drag === null && 'transition-transform duration-200',
        )}
        style={{ transform: `translateX(${offset}px)`, touchAction: 'pan-y' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <button
          type="button"
          aria-label={label}
          className="flex h-full w-full items-center gap-3 pl-4 text-left transition-colors active:bg-fill"
          onClick={() => {
            if (swiped.current) {
              swiped.current = false
              return
            }
            if (open) onOpenChange(false)
            else onTap()
          }}
        >
          {children}
        </button>
      </div>
    </div>
  )
}
