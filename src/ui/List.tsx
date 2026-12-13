import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from './cx'
import { ChevronRightIcon } from './icons'

export type ListGroupProps = {
  /** 群組上方的小標題 */
  header?: ReactNode
  /** 群組下方的說明文字 */
  footer?: ReactNode
  children: ReactNode
  className?: string
}

/** iOS 設定風格的圓角群組，內含多個 ListRow。 */
export function ListGroup({
  header,
  footer,
  children,
  className,
}: ListGroupProps) {
  return (
    <section className={cx('mx-4', className)}>
      {header != null && (
        <h2 className="mb-1.5 px-4 text-footnote text-muted uppercase">
          {header}
        </h2>
      )}
      <ul className="overflow-hidden rounded-card bg-surface">{children}</ul>
      {footer != null && (
        <p className="mt-1.5 px-4 text-footnote text-muted">{footer}</p>
      )}
    </section>
  )
}

export type ListRowProps = {
  title: ReactNode
  /** 標題下方的灰色小字 */
  subtitle?: ReactNode
  /** 左側：通常是 CategoryIcon */
  leading?: ReactNode
  /** 右側：金額、數值或開關 */
  trailing?: ReactNode
  /** 點擊動作；有 onClick 或 to 時整列可點並顯示箭頭（chevron=false 可隱藏） */
  onClick?: () => void
  /** 路由連結，例如 "/settings/accounts" */
  to?: string
  chevron?: boolean
  /** 危險動作（紅字），例如「刪除帳戶」 */
  destructive?: boolean
  className?: string
}

/** 列表的一列。最小高度 44 pt，分隔線從文字開始（與 iOS 相同）。 */
export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onClick,
  to,
  chevron,
  destructive = false,
  className,
}: ListRowProps) {
  const interactive = onClick != null || to != null
  const showChevron = chevron ?? (interactive && !destructive)

  const content = (
    <>
      {leading != null && <span className="shrink-0">{leading}</span>}
      <span className="flex min-h-11 min-w-0 flex-1 items-center gap-3 border-b border-separator py-2.5 pr-4 group-last/row:border-b-0">
        <span className="min-w-0 flex-1">
          <span
            className={cx(
              'block truncate text-body',
              destructive ? 'text-danger' : 'text-fg',
            )}
          >
            {title}
          </span>
          {subtitle != null && (
            <span className="block truncate text-subhead text-muted">
              {subtitle}
            </span>
          )}
        </span>
        {trailing != null && (
          <span className="shrink-0 text-body text-muted">{trailing}</span>
        )}
        {showChevron && (
          <ChevronRightIcon size={18} className="-mr-1 shrink-0 text-muted" />
        )}
      </span>
    </>
  )

  const rowClass = cx(
    'flex w-full min-h-11 items-center gap-3 pl-4 text-left',
    interactive && 'transition-colors active:bg-fill',
    className,
  )

  return (
    <li className="group/row">
      {to != null ? (
        <Link to={to} className={rowClass}>
          {content}
        </Link>
      ) : onClick != null ? (
        <button type="button" onClick={onClick} className={rowClass}>
          {content}
        </button>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  )
}
