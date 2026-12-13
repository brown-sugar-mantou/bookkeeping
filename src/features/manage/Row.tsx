import type { ReactNode } from 'react'

interface RowProps {
  title: ReactNode
  subtitle?: ReactNode
  leading?: ReactNode
  trailing?: ReactNode
  onClick: () => void
}

/** 可排序列表中的一列（外層 li 由 SortableList 提供）；外觀同 ui 的 ListRow。 */
export function Row({ title, subtitle, leading, trailing, onClick }: RowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-11 w-full items-center gap-3 pl-4 text-left transition-colors active:bg-fill"
    >
      {leading != null && <span className="shrink-0">{leading}</span>}
      <span className="flex min-h-11 min-w-0 flex-1 items-center gap-3 border-b border-separator py-2.5 group-last/row:border-b-0">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body text-fg">{title}</span>
          {subtitle != null && (
            <span className="block truncate text-subhead text-muted">
              {subtitle}
            </span>
          )}
        </span>
        {trailing != null && (
          <span className="shrink-0 text-body text-muted">{trailing}</span>
        )}
      </span>
    </button>
  )
}
