import { Link } from 'react-router'
import {
  currentMonth,
  useBudgetStatus,
  useMonthSummary,
  useSettings,
  useTransactions,
} from '../../data'
import {
  Amount,
  ChevronRightIcon,
  EmptyState,
  ListGroup,
  PageHeader,
  PlusIcon,
} from '../../ui'
import { backupReminderText } from './backupReminder'
import { BudgetProgress } from './BudgetProgress'
import { budgetRemainingText } from './budgetText'
import { DataBoundary } from './DataBoundary'
import { formatMonth } from './month'
import { TransactionRow } from './TransactionRow'
import { useLookups } from './useLookups'

/** 記一筆：由 T3 的全域面板偵測 ?entry=new 開啟 */
const NEW_ENTRY = { search: '?entry=new' }

export function HomePage() {
  return (
    <div className="pb-6">
      <PageHeader title="首頁" />
      <DataBoundary>
        <HomeContent />
      </DataBoundary>
    </div>
  )
}

function HomeContent() {
  const month = currentMonth()
  return (
    <div className="space-y-6">
      <BackupBanner />
      <SummaryCard month={month} />
      <div className="px-4">
        <Link
          to={NEW_ENTRY}
          className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-card bg-brand text-headline text-on-brand active:opacity-80"
        >
          <PlusIcon size={22} />
          記一筆
        </Link>
      </div>
      <RecentTransactions />
    </div>
  )
}

function BackupBanner() {
  const settings = useSettings()
  if (!settings) return null
  const text = backupReminderText(settings)
  if (!text) return null
  return (
    <Link
      to="/settings/backup"
      role="status"
      className="mx-4 flex min-h-11 items-center gap-3 rounded-card bg-warning-soft px-4 py-3 text-warning"
    >
      <span aria-hidden="true" className="text-xl">
        💾
      </span>
      <span className="flex-1 text-subhead">
        {text}，資料只存在這支手機，建議現在備份。
      </span>
      <ChevronRightIcon size={18} className="shrink-0" />
    </Link>
  )
}

function SummaryCard({ month }: { month: string }) {
  const summary = useMonthSummary(month)
  const budget = useBudgetStatus(month)
  if (!summary || !budget) return <div className="mx-4 h-40" />
  const remaining = budgetRemainingText(budget)
  return (
    <section aria-label="本月摘要" className="mx-4 rounded-card bg-surface p-4">
      <h2 className="text-subhead text-muted">{formatMonth(month)}支出</h2>
      <Amount value={summary.expense} size="xl" />
      <dl className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <dt className="text-footnote text-muted">收入</dt>
          <dd>
            <Amount value={summary.income} kind="income" unsigned />
          </dd>
        </div>
        <div>
          <dt className="text-footnote text-muted">結餘</dt>
          <dd>
            <Amount value={summary.net} />
          </dd>
        </div>
      </dl>
      <div className="mt-4 border-t border-separator pt-3">
        {budget.budget == null ? (
          <Link
            to="/settings/budget"
            className="flex min-h-11 items-center justify-between text-subhead text-brand"
          >
            設定每月預算
            <ChevronRightIcon size={18} />
          </Link>
        ) : (
          <Link to="/settings/budget" className="block" aria-label="預算設定">
            <p
              className={`mb-2 text-headline ${
                budget.remaining != null && budget.remaining < 0
                  ? 'text-expense'
                  : 'text-fg'
              }`}
            >
              {remaining}
            </p>
            <BudgetProgress status={budget} />
          </Link>
        )}
      </div>
    </section>
  )
}

function RecentTransactions() {
  const transactions = useTransactions({ limit: 5 })
  const lookups = useLookups()
  if (!transactions || !lookups) return null
  if (transactions.length === 0) {
    return (
      <EmptyState
        icon="📝"
        title="還沒有任何記錄"
        description="點「記一筆」開始記帳。"
      />
    )
  }
  return (
    <ListGroup
      header="最近交易"
      footer={
        <Link to="/transactions" className="text-brand">
          查看全部
        </Link>
      }
    >
      {transactions.map((tx) => (
        <TransactionRow key={tx.id} tx={tx} {...lookups} />
      ))}
    </ListGroup>
  )
}
