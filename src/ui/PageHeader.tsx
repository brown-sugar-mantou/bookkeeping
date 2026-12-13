import type { ReactNode } from 'react'
import { cx } from './cx'

export type PageHeaderProps = {
  title: ReactNode
  /** 標題右側的動作，例如 IconButton */
  actions?: ReactNode
  /** 標題左上方的返回等動作 */
  leading?: ReactNode
  className?: string
}

/** 分頁頂端的大標題（iOS Large Title）。安全區域由外框處理。 */
export function PageHeader({
  title,
  actions,
  leading,
  className,
}: PageHeaderProps) {
  return (
    <header className={cx('px-4 pt-2 pb-2', className)}>
      {(leading != null || actions != null) && (
        <div className="-mx-2 flex min-h-11 items-center justify-between">
          <div className="flex items-center">{leading}</div>
          <div className="flex items-center">{actions}</div>
        </div>
      )}
      <h1 className="text-large-title text-fg">{title}</h1>
    </header>
  )
}
