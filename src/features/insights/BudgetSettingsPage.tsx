import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import {
  currentMonth,
  parseAmountInput,
  setMonthlyBudget,
  useBudgetStatus,
  type BudgetStatus,
} from '../../data'
import { Button, ChevronLeftIcon, ListGroup, PageHeader } from '../../ui'
import { BudgetProgress } from './BudgetProgress'
import { budgetRemainingText } from './budgetText'
import { DataBoundary } from './DataBoundary'

/** 設定 → 每月預算：設定從本月起的每月整體預算 */
export function BudgetSettingsPage() {
  return (
    <div className="pb-6">
      <PageHeader
        title="每月預算"
        leading={
          <Link
            to="/settings"
            className="flex min-h-11 items-center px-2 text-body text-brand"
          >
            <ChevronLeftIcon />
            設定
          </Link>
        }
      />
      <DataBoundary>
        <BudgetSettings />
      </DataBoundary>
    </div>
  )
}

function BudgetSettings() {
  const month = currentMonth()
  const status = useBudgetStatus(month)
  if (!status) return null
  // 換月時重設表單
  return <BudgetForm key={month} month={month} status={status} />
}

function BudgetForm({
  month,
  status,
}: {
  month: string
  status: BudgetStatus
}) {
  const [text, setText] = useState(
    status.budget == null ? '' : String(status.budget),
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)

  const save = async (amount: number | null) => {
    setSaving(true)
    setError(null)
    try {
      await setMonthlyBudget(month, amount)
      setSaved(amount == null ? '已取消每月預算' : '已儲存')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSaved(null)
    const amount = parseAmountInput(text, 'TWD')
    if (amount == null || amount <= 0) {
      setError('請輸入大於 0 的整數金額')
      return
    }
    void save(amount)
  }

  const remaining = budgetRemainingText(status)

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="space-y-3" noValidate>
        <ListGroup footer="從本月起每個月套用，之後可隨時調整；以前的月份不受影響。">
          <li className="flex min-h-11 items-center gap-3 px-4">
            <label htmlFor="budget-amount" className="text-body text-fg">
              每月預算
            </label>
            <span className="text-body text-muted">$</span>
            <input
              id="budget-amount"
              inputMode="numeric"
              autoComplete="off"
              placeholder="例如 20000"
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                setError(null)
                setSaved(null)
              }}
              aria-invalid={error != null}
              aria-describedby={error ? 'budget-error' : undefined}
              className="tabular min-h-11 min-w-0 flex-1 bg-transparent text-right text-callout text-fg outline-none"
            />
          </li>
        </ListGroup>
        {error && (
          <p
            id="budget-error"
            role="alert"
            className="px-8 text-footnote text-danger"
          >
            {error}
          </p>
        )}
        {saved && (
          <p role="status" className="px-8 text-footnote text-income">
            {saved}
          </p>
        )}
        <div className="space-y-2 px-4">
          <Button type="submit" size="lg" block disabled={saving}>
            儲存
          </Button>
          {status.budget != null && (
            <Button
              variant="danger"
              block
              disabled={saving}
              onClick={() => {
                setText('')
                void save(null)
              }}
            >
              取消每月預算
            </Button>
          )}
        </div>
      </form>

      {status.budget != null && (
        <section
          aria-label="本月預算狀況"
          className="mx-4 rounded-card bg-surface p-4"
        >
          <p className="mb-2 text-headline text-fg">本月{remaining}</p>
          <BudgetProgress status={status} />
        </section>
      )}
    </div>
  )
}
