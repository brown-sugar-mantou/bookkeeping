import type {
  DateString,
  Id,
  MonthString,
  TransactionFilter,
  TransactionType,
} from '../../data'

/** 期間：依月份切換、全部期間、或自訂起迄日 */
export type Period =
  | { kind: 'month'; month: MonthString }
  | { kind: 'all' }
  | { kind: 'range'; from: DateString | null; to: DateString | null }

/** 篩選面板的狀態（不含期間與搜尋） */
export interface FilterOptions {
  types: TransactionType[]
  categoryIds: Id[]
  accountIds: Id[]
}

export const EMPTY_FILTER_OPTIONS: FilterOptions = {
  types: [],
  categoryIds: [],
  accountIds: [],
}

export interface ListQuery {
  period: Period
  search: string
  options: FilterOptions
}

/** 篩選面板中被選取的條件數（期間不是「依月份」也算一個） */
export function countActiveFilters(query: ListQuery): number {
  const { options, period } = query
  return (
    (options.types.length > 0 ? 1 : 0) +
    (options.categoryIds.length > 0 ? 1 : 0) +
    (options.accountIds.length > 0 ? 1 : 0) +
    (period.kind === 'month' ? 0 : 1)
  )
}

/** 是否有任何會縮小結果的條件（用來決定空狀態文字） */
export function isNarrowed(query: ListQuery): boolean {
  return query.search.trim() !== '' || countActiveFilters(query) > 0
}

/**
 * 畫面狀態 → 資料層的 TransactionFilter。
 * - 只選轉帳時忽略分類（轉帳沒有分類）。
 * - 有選分類但類型含轉帳時，轉帳會被分類條件排除，所以把轉帳拿掉以免誤導。
 */
export function toTransactionFilter(query: ListQuery): TransactionFilter {
  const filter: TransactionFilter = {}
  const { period, options } = query

  if (period.kind === 'month') {
    filter.month = period.month
  } else if (period.kind === 'range') {
    let { from, to } = period
    if (from && to && from > to) [from, to] = [to, from]
    if (from) filter.from = from
    if (to) filter.to = to
  }

  let types = options.types
  const onlyTransfer = types.length === 1 && types[0] === 'transfer'
  if (options.categoryIds.length > 0 && !onlyTransfer) {
    filter.categoryIds = [...options.categoryIds]
    if (types.length > 0) types = types.filter((t) => t !== 'transfer')
  }
  // 三種都選等於不限
  if (types.length > 0 && types.length < 3) filter.types = [...types]

  if (options.accountIds.length > 0) filter.accountIds = [...options.accountIds]

  const search = query.search.trim()
  if (search) filter.search = search

  return filter
}
