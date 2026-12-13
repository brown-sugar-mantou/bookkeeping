import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  addMonths,
  currentMonth,
  deleteTransaction,
  restoreTransaction,
  today,
  useAccounts,
  useCategories,
  useCategoryMap,
  useTransactions,
  type Account,
  type Category,
  type Id,
  type MonthString,
  type Transaction,
} from '../../data'
import {
  Amount,
  Button,
  CategoryIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EmptyState,
  FilterIcon,
  IconButton,
  PageHeader,
  SearchIcon,
  formatAmount,
} from '../../ui'
import { ErrorBoundary } from './ErrorBoundary'
import { FilterSheet, type FilterDraft, type PeriodKind } from './FilterSheet'
import {
  EMPTY_FILTER_OPTIONS,
  countActiveFilters,
  isNarrowed,
  toTransactionFilter,
  type FilterOptions,
  type ListQuery,
  type Period,
} from './filters'
import { formatDate, formatDayHeader, formatMonth } from './format'
import { groupByDay, totals, type ListRow } from './grouping'
import { SwipeRow } from './SwipeRow'
import { UndoToast } from './UndoToast'
import { VirtualList } from './VirtualList'

const DAY_HEIGHT = 40
const ROW_HEIGHT = 64
const SEARCH_DEBOUNCE_MS = 200

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

/** 交易列表（畫面 2）：依日分組、月份切換、搜尋備註、篩選、左滑刪除 */
export function TransactionsPage() {
  const [month, setMonth] = useState<MonthString>(() => currentMonth())
  const [periodKind, setPeriodKind] = useState<PeriodKind>('month')
  const [range, setRange] = useState({ from: '', to: '' })
  const [options, setOptions] = useState<FilterOptions>(EMPTY_FILTER_OPTIONS)
  const [searchText, setSearchText] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const search = useDebounced(searchText, SEARCH_DEBOUNCE_MS)

  const period: Period =
    periodKind === 'month'
      ? { kind: 'month', month }
      : periodKind === 'all'
        ? { kind: 'all' }
        : { kind: 'range', from: range.from || null, to: range.to || null }
  const query: ListQuery = { period, search, options }
  const activeFilters = countActiveFilters(query)

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="明細"
        actions={
          <span className="relative">
            <IconButton
              label={
                activeFilters > 0 ? `篩選（已選 ${activeFilters} 項）` : '篩選'
              }
              onClick={() => setFilterOpen(true)}
            >
              <FilterIcon />
            </IconButton>
            {activeFilters > 0 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-on-brand"
              >
                {activeFilters}
              </span>
            )}
          </span>
        }
      />

      <div className="px-4">
        {periodKind === 'month' ? (
          <div className="flex items-center justify-between">
            <IconButton
              label="上個月"
              onClick={() => setMonth((m) => addMonths(m, -1))}
            >
              <ChevronLeftIcon />
            </IconButton>
            <h2 className="text-headline" aria-live="polite">
              {formatMonth(month)}
            </h2>
            <IconButton
              label="下個月"
              onClick={() => setMonth((m) => addMonths(m, 1))}
            >
              <ChevronRightIcon />
            </IconButton>
          </div>
        ) : (
          <div className="flex min-h-11 items-center justify-between">
            <h2 className="text-headline">
              {periodKind === 'all'
                ? '全部期間'
                : `${range.from ? formatDate(range.from) : '最早'} – ${
                    range.to ? formatDate(range.to) : '今天'
                  }`}
            </h2>
            <Button variant="plain" onClick={() => setPeriodKind('month')}>
              改回依月份
            </Button>
          </div>
        )}

        <label className="mt-1 flex min-h-11 items-center gap-2 rounded-xl bg-fill px-3 text-muted">
          <SearchIcon size={18} />
          <input
            type="search"
            enterKeyHint="search"
            placeholder="搜尋備註"
            aria-label="搜尋備註"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-callout text-fg outline-none placeholder:text-muted"
          />
        </label>
      </div>

      <ErrorBoundary>
        <TransactionsView
          query={query}
          filterOpen={filterOpen}
          onCloseFilter={() => setFilterOpen(false)}
          onApplyFilter={(draft) => {
            setOptions(draft.options)
            setPeriodKind(draft.periodKind)
            setRange({ from: draft.from, to: draft.to })
            setFilterOpen(false)
          }}
          onClearAll={() => {
            setOptions(EMPTY_FILTER_OPTIONS)
            setPeriodKind('month')
            setSearchText('')
          }}
          filterDraft={{ options, periodKind, ...range }}
        />
      </ErrorBoundary>
    </div>
  )
}

interface ViewProps {
  query: ListQuery
  filterOpen: boolean
  filterDraft: FilterDraft
  onCloseFilter: () => void
  onApplyFilter: (draft: FilterDraft) => void
  onClearAll: () => void
}

function TransactionsView({
  query,
  filterOpen,
  filterDraft,
  onCloseFilter,
  onApplyFilter,
  onClearAll,
}: ViewProps) {
  const navigate = useNavigate()
  const transactions = useTransactions(toTransactionFilter(query))
  const categoryMap = useCategoryMap()
  const accounts = useAccounts({ includeArchived: true })
  const categories = useCategories({ includeArchived: true })

  const [openId, setOpenId] = useState<Id | null>(null)
  const [undo, setUndo] = useState<{ id: Id; message: string } | null>(null)
  const dismissUndo = useCallback(() => setUndo(null), [])

  const accountMap = useMemo(
    () => new Map((accounts ?? []).map((a) => [a.id, a])),
    [accounts],
  )
  const rows = useMemo(() => groupByDay(transactions ?? []), [transactions])
  const sum = useMemo(() => totals(transactions ?? []), [transactions])
  const todayDate = today()

  async function remove(t: Transaction, label: string) {
    setOpenId(null)
    await deleteTransaction(t.id)
    setUndo({ id: t.id, message: `已刪除 ${label}` })
  }

  async function undoDelete() {
    if (!undo) return
    const { id } = undo
    setUndo(null)
    await restoreTransaction(id)
  }

  const renderRow = (row: ListRow) => {
    if (row.kind === 'day') {
      return (
        <div className="flex h-full items-end justify-between gap-2 bg-bg px-4 pb-1.5 text-footnote text-muted">
          <span className="truncate">
            {formatDayHeader(row.date, todayDate)}
          </span>
          <span className="flex shrink-0 gap-2">
            {row.income > 0 && (
              <span>
                收入 <Amount value={row.income} kind="income" size="sm" />
              </span>
            )}
            {row.expense > 0 && (
              <span>
                支出 <Amount value={row.expense} kind="expense" size="sm" />
              </span>
            )}
          </span>
        </div>
      )
    }
    const t = row.transaction
    const info = describe(t, categoryMap, accountMap)
    return (
      <SwipeRow
        label={info.label}
        open={openId === t.id}
        onOpenChange={(o) => setOpenId(o ? t.id : null)}
        onTap={() => navigate({ search: `?entry=${t.id}` })}
        onDelete={() => void remove(t, info.label)}
      >
        <CategoryIcon icon={info.icon} color={info.color} />
        <span className="flex h-full min-w-0 flex-1 items-center gap-3 border-b border-separator pr-4">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-body text-fg">
              {info.title}
            </span>
            {info.subtitle && (
              <span className="block truncate text-subhead text-muted">
                {info.subtitle}
              </span>
            )}
          </span>
          <Amount value={t.amount} currency={t.currency} kind={t.type} />
        </span>
      </SwipeRow>
    )
  }

  const loading = transactions === undefined

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {!loading && transactions.length > 0 && (
        <p className="flex gap-4 px-4 pt-2 text-footnote text-muted">
          <span>
            收入 <Amount value={sum.income} kind="income" size="sm" />
          </span>
          <span>
            支出 <Amount value={sum.expense} kind="expense" size="sm" />
          </span>
          <span className="ml-auto">{transactions.length} 筆</span>
        </p>
      )}

      {loading ? null : transactions.length === 0 ? (
        isNarrowed(query) ? (
          <EmptyState
            icon="🔍"
            title="找不到符合的交易"
            description="試試其他關鍵字或調整篩選條件。"
            action={
              <Button variant="secondary" onClick={onClearAll}>
                清除搜尋與篩選
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon="🧾"
            title={
              query.period.kind === 'month'
                ? `${formatMonth(query.period.month)}還沒有記帳`
                : '還沒有記帳'
            }
            description="點「記一筆」新增第一筆交易。"
            action={
              <Button onClick={() => navigate({ search: '?entry=new' })}>
                記一筆
              </Button>
            }
          />
        )
      ) : (
        <VirtualList
          aria-label="交易列表"
          className="min-h-0 flex-1"
          items={rows}
          itemKey={(r) => r.key}
          itemHeight={(r) => (r.kind === 'day' ? DAY_HEIGHT : ROW_HEIGHT)}
          renderItem={renderRow}
          bottomPadding={undo ? 72 : 16}
        />
      )}

      {undo && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3">
          <UndoToast
            message={undo.message}
            onUndo={() => void undoDelete()}
            onDismiss={dismissUndo}
          />
        </div>
      )}

      <FilterSheet
        open={filterOpen}
        initial={filterDraft}
        categories={categories ?? []}
        accounts={accounts ?? []}
        onApply={onApplyFilter}
        onClose={onCloseFilter}
      />
    </div>
  )
}

interface RowInfo {
  icon: string
  color: string | null
  title: string
  subtitle: string
  /** 螢幕閱讀器與「已刪除」提示用 */
  label: string
}

function describe(
  t: Transaction,
  categoryMap: Map<Id, Category> | undefined,
  accountMap: Map<Id, Account>,
): RowInfo {
  const amount = formatAmount(t.amount, t.currency)
  const accountName = accountMap.get(t.accountId)?.name ?? ''
  if (t.type === 'transfer') {
    const to = accountMap.get(t.toAccountId)?.name ?? ''
    const route = `${accountName} → ${to}`
    return {
      icon: '🔁',
      color: 'blue',
      title: t.note || '轉帳',
      subtitle: t.note ? `轉帳 · ${route}` : route,
      label: `${t.note || '轉帳'} ${amount}`,
    }
  }
  const category = categoryMap?.get(t.categoryId)
  const title = category?.name ?? '未分類'
  return {
    icon: category?.icon ?? '❔',
    color: category?.color ?? null,
    title,
    subtitle: t.note ? `${t.note} · ${accountName}` : accountName,
    label: `${t.note || title} ${t.type === 'expense' ? '支出' : '收入'} ${amount}`,
  }
}
