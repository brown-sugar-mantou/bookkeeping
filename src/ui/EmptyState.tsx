import type { ReactNode } from 'react'
import { cx } from './cx'

export type EmptyStateProps = {
  /** 大圖示，通常是 emoji */
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  /** 例如 <Button>記一筆</Button> */
  action?: ReactNode
  className?: string
}

/** 沒有資料、沒有搜尋結果時的提示。 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cx(
        'flex flex-col items-center px-8 py-12 text-center',
        className,
      )}
    >
      {icon != null && (
        <div aria-hidden="true" className="mb-3 text-5xl leading-none">
          {icon}
        </div>
      )}
      <p className="text-headline text-fg">{title}</p>
      {description != null && (
        <p className="mt-1 text-subhead text-muted">{description}</p>
      )}
      {action != null && <div className="mt-5">{action}</div>}
    </div>
  )
}
