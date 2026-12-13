import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from './Button'
import { cx } from './cx'
import { CloseIcon } from './icons'

export type BottomSheetProps = {
  open: boolean
  onClose: () => void
  /** 面板標題（同時作為對話框名稱） */
  title: ReactNode
  children: ReactNode
  /** 標題列右側的主要動作，例如「儲存」；不給則顯示關閉按鈕 */
  action?: ReactNode
  /** 固定在面板底部、不隨內容捲動的區塊（例如金額鍵盤） */
  footer?: ReactNode
  className?: string
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * 從底部滑出的面板（記一筆、篩選等）。
 * 點背景或按 Esc 關閉；開啟時鎖住背景捲動，焦點留在面板內，關閉後焦點回到原本的按鈕。
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
  action,
  footer,
  className,
}: BottomSheetProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [open])

  if (!open) return null

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
      return
    }
    if (e.key !== 'Tab' || !panelRef.current) return
    const items = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
    )
    if (items.length === 0) {
      e.preventDefault()
      return
    }
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div
        aria-hidden="true"
        data-testid="sheet-backdrop"
        className="absolute inset-0 animate-fade-in bg-scrim"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={cx(
          'relative flex max-h-[92dvh] animate-sheet-in flex-col rounded-t-sheet bg-surface-2 text-fg shadow-2xl outline-none',
          className,
        )}
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2 h-1.5 w-9 shrink-0 rounded-full bg-separator"
        />
        <div className="flex shrink-0 items-center gap-2 px-2 pt-1">
          <h2
            id={titleId}
            className="min-w-0 flex-1 truncate pl-2 text-headline"
          >
            {title}
          </h2>
          {action ?? (
            <IconButton label="關閉" variant="filled" onClick={onClose}>
              <CloseIcon size={18} />
            </IconButton>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-safe">
          {children}
        </div>
        {footer != null ? (
          <div className="shrink-0 border-t border-separator px-safe pb-safe">
            {footer}
          </div>
        ) : (
          <div aria-hidden="true" className="shrink-0 pb-safe-4" />
        )}
      </div>
    </div>,
    document.body,
  )
}
