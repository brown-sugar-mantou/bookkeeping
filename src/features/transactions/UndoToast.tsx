import { useEffect } from 'react'

export interface UndoToastProps {
  message: string
  onUndo: () => void
  onDismiss: () => void
  /** 幾毫秒後自動消失，預設 5 秒 */
  duration?: number
}

/** 刪除後的「復原」提示條 */
export function UndoToast({
  message,
  onUndo,
  onDismiss,
  duration = 5000,
}: UndoToastProps) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, duration)
    return () => clearTimeout(timer)
  }, [message, onDismiss, duration])

  return (
    <div
      role="status"
      className="pointer-events-auto mx-4 flex min-h-11 items-center gap-3 rounded-xl bg-fg py-1 pr-1 pl-4 text-bg shadow-lg"
    >
      <span className="min-w-0 flex-1 truncate text-subhead">{message}</span>
      <button
        type="button"
        onClick={onUndo}
        className="min-h-11 min-w-11 rounded-lg px-3 text-subhead font-semibold text-brand"
      >
        復原
      </button>
    </div>
  )
}
