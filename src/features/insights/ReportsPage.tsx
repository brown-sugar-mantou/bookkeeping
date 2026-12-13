import { lazy, Suspense } from 'react'
import { useSearchParams } from 'react-router'
import {
  useCategoryMap,
  useCategoryTotals,
  useMonthlyTrend,
  useMonthSummary,
  type CategoryKind,
  type MonthString,
} from '../../data'
import {
  Amount,
  CategoryIcon,
  categoryColor,
  EmptyState,
  formatAmount,
  ListGroup,
  ListRow,
  PageHeader,
  SegmentedControl,
} from '../../ui'
import type { PieDatum } from './charts'
import { DataBoundary } from './DataBoundary'
import { monthFromParam } from './month'
import { MonthSwitcher } from './MonthSwitcher'
import { OTHER_SLICE_ID, percentOf, toPieSlices } from './pie'

// Recharts 較大，只在打開報表時才載入，讓首頁啟動快一點
const CategoryPie = lazy(() =>
  import('./charts').then((m) => ({ default: m.CategoryPie })),
)
const TrendChart = lazy(() =>
  import('./charts').then((m) => ({ default: m.TrendChart })),
)

const KIND_OPTIONS = [
  { value: 'expense', label: '支出' },
  { value: 'income', label: '收入' },
] as const

export function ReportsPage() {
  return (
    <div className="pb-6">
      <PageHeader title="報表" />
      <DataBoundary>
        <ReportsContent />
      </DataBoundary>
    </div>
  )
}

function ReportsContent() {
  const [params, setParams] = useSearchParams()
  const month = monthFromParam(params.get('month'))
  const kind: CategoryKind =
    params.get('kind') === 'income' ? 'income' : 'expense'

  const update = (next: { month?: MonthString; kind?: CategoryKind }) => {
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        if (next.month) p.set('month', next.month)
        if (next.kind) p.set('kind', next.kind)
        return p
      },
      { replace: true },
    )
  }

  return (
    <div className="space-y-6">
      <MonthSwitcher month={month} onChange={(m) => update({ month: m })} />
      <MonthBody
        month={month}
        kind={kind}
        onKind={(k) => update({ kind: k })}
      />
      <section aria-label="近 6 個月收支" className="mx-4">
        <h2 className="mb-1.5 px-4 text-footnote text-muted">近 6 個月收支</h2>
        <div className="rounded-card bg-surface p-3">
          <Trend month={month} onSelect={(m) => update({ month: m })} />
        </div>
      </section>
    </div>
  )
}

function MonthBody({
  month,
  kind,
  onKind,
}: {
  month: MonthString
  kind: CategoryKind
  onKind: (kind: CategoryKind) => void
}) {
  const summary = useMonthSummary(month)
  const totals = useCategoryTotals(month, kind)
  const categories = useCategoryMap()
  if (!summary || !totals || !categories) return <div className="h-80" />

  const summaryCard = (
    <section
      aria-label="當月收支"
      className="mx-4 grid grid-cols-3 gap-2 rounded-card bg-surface p-4"
    >
      {(
        [
          ['收入', summary.income, 'income'],
          ['支出', summary.expense, 'expense'],
          ['結餘', summary.net, 'neutral'],
        ] as const
      ).map(([label, value, k]) => (
        <div key={label} className="min-w-0">
          <p className="text-footnote text-muted">{label}</p>
          <Amount value={value} kind={k} unsigned size="md" />
        </div>
      ))}
    </section>
  )

  if (summary.count === 0) {
    return (
      <>
        {summaryCard}
        <EmptyState
          icon="📊"
          title="這個月沒有收支記錄"
          description="記帳後這裡會顯示分類圓餅圖與排行。"
        />
      </>
    )
  }

  const total = totals.reduce((sum, t) => sum + t.total, 0)
  const slices = toPieSlices(totals)
  const pieData: PieDatum[] = slices.map((s) => {
    const c = categories.get(s.id)
    return {
      name: s.id === OTHER_SLICE_ID ? '其他' : (c?.name ?? '未分類'),
      value: s.total,
      fill:
        s.id === OTHER_SLICE_ID
          ? categoryColor('gray')
          : categoryColor(c?.color),
    }
  })
  const kindLabel = kind === 'income' ? '收入' : '支出'

  return (
    <>
      {summaryCard}
      <div className="px-4">
        <SegmentedControl
          label="報表類型"
          options={KIND_OPTIONS}
          value={kind}
          onChange={onKind}
        />
      </div>
      {totals.length === 0 ? (
        <EmptyState icon="📊" title={`這個月沒有${kindLabel}`} />
      ) : (
        <>
          <Suspense fallback={<div className="mx-auto size-52" />}>
            <CategoryPie
              data={pieData}
              centerLabel={`總${kindLabel}`}
              centerValue={formatAmount(total)}
            />
          </Suspense>
          <ListGroup header={`${kindLabel}分類排行`}>
            {totals.map((t) => {
              const c = categories.get(t.categoryId)
              return (
                <ListRow
                  key={t.categoryId}
                  to={`/reports/category/${encodeURIComponent(t.categoryId)}?month=${month}`}
                  leading={
                    <CategoryIcon
                      icon={c?.icon ?? '❓'}
                      color={c?.color ?? 'gray'}
                    />
                  }
                  title={c?.name ?? '未分類'}
                  subtitle={`${percentOf(t.total, total)}% · ${t.count} 筆`}
                  trailing={<Amount value={t.total} />}
                />
              )
            })}
          </ListGroup>
        </>
      )}
    </>
  )
}

function Trend({
  month,
  onSelect,
}: {
  month: MonthString
  onSelect: (m: MonthString) => void
}) {
  const trend = useMonthlyTrend(month, 6)
  if (!trend) return <div className="h-52" />
  if (trend.every((m) => m.income === 0 && m.expense === 0)) {
    return (
      <p className="py-16 text-center text-subhead text-muted">
        近 6 個月沒有收支記錄
      </p>
    )
  }
  return (
    <Suspense fallback={<div className="h-52" />}>
      <TrendChart data={trend} selected={month} onSelect={onSelect} />
    </Suspense>
  )
}
