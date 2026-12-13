import { addMonths, currentMonth, type MonthString } from '../../data'
import { ChevronLeftIcon, ChevronRightIcon, IconButton } from '../../ui'
import { formatMonth } from './month'

/** 上一月／下一月切換；不能切到未來月份。 */
export function MonthSwitcher({
  month,
  onChange,
}: {
  month: MonthString
  onChange: (month: MonthString) => void
}) {
  const isCurrent = month >= currentMonth()
  return (
    <div className="mx-4 flex items-center justify-between rounded-card bg-surface">
      <IconButton label="上個月" onClick={() => onChange(addMonths(month, -1))}>
        <ChevronLeftIcon />
      </IconButton>
      <span className="text-headline text-fg" aria-live="polite">
        {formatMonth(month)}
      </span>
      <IconButton
        label="下個月"
        disabled={isCurrent}
        onClick={() => onChange(addMonths(month, 1))}
      >
        <ChevronRightIcon />
      </IconButton>
    </div>
  )
}
