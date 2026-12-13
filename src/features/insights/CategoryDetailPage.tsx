import { Link, useParams, useSearchParams } from 'react-router'
import { useTransactions, type MonthString } from '../../data'
import {
  Amount,
  CategoryIcon,
  ChevronLeftIcon,
  EmptyState,
  ListGroup,
  PageHeader,
} from '../../ui'
import { DataBoundary } from './DataBoundary'
import { formatMonth, monthFromParam } from './month'
import { MonthSwitcher } from './MonthSwitcher'
import { TransactionRow } from './TransactionRow'
import { useLookups } from './useLookups'

/** 報表點入：某分類當月的交易 */
export function CategoryDetailPage() {
  const { categoryId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const month = monthFromParam(params.get('month'))
  return (
    <DataBoundary>
      <CategoryDetail
        categoryId={categoryId}
        month={month}
        onMonth={(m) => {
          setParams(
            (prev) => {
              const p = new URLSearchParams(prev)
              p.set('month', m)
              return p
            },
            { replace: true },
          )
        }}
      />
    </DataBoundary>
  )
}

function CategoryDetail({
  categoryId,
  month,
  onMonth,
}: {
  categoryId: string
  month: MonthString
  onMonth: (m: MonthString) => void
}) {
  const lookups = useLookups()
  const transactions = useTransactions({ month, categoryIds: [categoryId] })
  const category = lookups?.categories.get(categoryId)
  const back = (
    <Link
      to={`/reports?month=${month}${category?.kind === 'income' ? '&kind=income' : ''}`}
      className="flex min-h-11 items-center px-2 text-body text-brand"
    >
      <ChevronLeftIcon />
      報表
    </Link>
  )
  if (!lookups || !transactions) {
    return <PageHeader title="分類明細" leading={back} />
  }
  if (!category) {
    return (
      <>
        <PageHeader title="分類明細" leading={back} />
        <EmptyState icon="❓" title="找不到這個分類" />
      </>
    )
  }
  const total = transactions.reduce((sum, tx) => sum + tx.amount, 0)
  return (
    <div className="space-y-6 pb-6">
      <PageHeader title={category.name} leading={back} />
      <MonthSwitcher month={month} onChange={onMonth} />
      <section
        aria-label="分類合計"
        className="mx-4 flex items-center gap-3 rounded-card bg-surface p-4"
      >
        <CategoryIcon icon={category.icon} color={category.color} size="lg" />
        <div className="flex-1">
          <p className="text-footnote text-muted">
            {formatMonth(month)} · {transactions.length} 筆
          </p>
          <Amount value={total} size="lg" />
        </div>
      </section>
      {transactions.length === 0 ? (
        <EmptyState icon="🗓️" title="這個月沒有這個分類的記錄" />
      ) : (
        <ListGroup>
          {transactions.map((tx) => (
            <TransactionRow key={tx.id} tx={tx} {...lookups} />
          ))}
        </ListGroup>
      )}
    </div>
  )
}
