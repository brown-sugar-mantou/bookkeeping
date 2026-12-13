import type { BudgetStatus } from '../../data'
import { cx, formatAmount } from '../../ui'

/** 預算進度條：已花費 / 預算；超支時整條變紅。 */
export function BudgetProgress({ status }: { status: BudgetStatus }) {
  if (status.budget == null || status.ratio == null) return null
  const over = status.remaining != null && status.remaining < 0
  const percent = Math.round(status.ratio * 100)
  return (
    <div>
      <div
        role="progressbar"
        aria-label="預算使用比例"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(percent, 100)}
        aria-valuetext={`已使用 ${percent}%`}
        className="h-2 overflow-hidden rounded-full bg-fill"
      >
        <div
          className={cx(
            'h-full rounded-full',
            over
              ? 'bg-expense'
              : status.ratio >= 0.8
                ? 'bg-warning'
                : 'bg-brand',
          )}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-footnote text-muted">
        <span>
          已用 {formatAmount(status.spent)}（{percent}%）
        </span>
        <span>預算 {formatAmount(status.budget)}</span>
      </div>
    </div>
  )
}
