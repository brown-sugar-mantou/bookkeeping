import type { BudgetStatus } from '../../data'
import { formatAmount } from '../../ui'

/** 剩餘金額文字，例如「還剩 $3,200」或「超支 $500」 */
export function budgetRemainingText(status: BudgetStatus): string | null {
  if (status.remaining == null) return null
  return status.remaining >= 0
    ? `還剩 ${formatAmount(status.remaining)}`
    : `超支 ${formatAmount(-status.remaining)}`
}
