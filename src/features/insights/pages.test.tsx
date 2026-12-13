import { screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as data from '../../data'
import { BudgetSettingsPage } from './BudgetSettingsPage'
import { CategoryDetailPage } from './CategoryDetailPage'
import { HomePage } from './HomePage'
import { ReportsPage } from './ReportsPage'
import {
  ACCOUNTS,
  BUDGET,
  CATEGORIES,
  EXPENSE_TOTALS,
  FOOD_TXS,
  RECENT,
  SUMMARY,
  TREND,
} from './testData'
import { freezeToday, renderAt, stubResizeObserver } from './testUtils'

vi.mock('../../data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../data')>()
  return {
    ...actual,
    useMonthSummary: vi.fn(),
    useBudgetStatus: vi.fn(),
    useSettings: vi.fn(),
    useTransactions: vi.fn(),
    useCategoryMap: vi.fn(),
    useAccounts: vi.fn(),
    useCategoryTotals: vi.fn(),
    useMonthlyTrend: vi.fn(),
    setMonthlyBudget: vi.fn(),
  }
})

const m = vi.mocked(data)
const EMPTY_SUMMARY = { income: 0, expense: 0, net: 0, count: 0 }

beforeEach(() => {
  freezeToday()
  stubResizeObserver()
  m.useMonthSummary.mockImplementation((month) =>
    month === '2026-12' ? SUMMARY : { ...EMPTY_SUMMARY, month },
  )
  m.useBudgetStatus.mockReturnValue(BUDGET)
  m.useSettings.mockReturnValue({
    ...data.DEFAULT_SETTINGS,
    lastBackupAt: Date.now() - 1000,
  })
  m.useTransactions.mockReturnValue(RECENT)
  m.useCategoryMap.mockReturnValue(new Map(CATEGORIES.map((c) => [c.id, c])))
  m.useAccounts.mockReturnValue(ACCOUNTS)
  m.useCategoryTotals.mockImplementation((month, kind) =>
    month === '2026-12' && kind === 'expense'
      ? EXPENSE_TOTALS
      : month === '2026-12'
        ? [{ categoryId: 'salary', total: 50000, count: 1 }]
        : [],
  )
  m.useMonthlyTrend.mockReturnValue(TREND)
  m.setMonthlyBudget.mockResolvedValue(undefined)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('首頁', () => {
  it('顯示本月收支、結餘與預算剩餘', () => {
    renderAt('/', '/', <HomePage />)
    const card = screen.getByRole('region', { name: '本月摘要' })
    expect(card).toHaveTextContent('2026 年 12 月支出')
    expect(card).toHaveTextContent('$5,750')
    expect(card).toHaveTextContent('$50,000')
    expect(card).toHaveTextContent('$44,250')
    expect(card).toHaveTextContent('還剩 $14,250')
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '29',
    )
    expect(m.useMonthSummary).toHaveBeenCalledWith('2026-12')
  })

  it('最近 5 筆交易，含轉帳與收入', () => {
    renderAt('/', '/', <HomePage />)
    expect(m.useTransactions).toHaveBeenCalledWith({ limit: 5 })
    const list = screen.getByRole('list')
    const rows = within(list).getAllByRole('listitem')
    expect(rows).toHaveLength(5)
    expect(rows[0]).toHaveTextContent('餐飲')
    expect(rows[0]).toHaveTextContent('12/13 · 午餐')
    expect(rows[0]).toHaveTextContent('-$120')
    expect(rows[1]).toHaveTextContent('銀行 → 現金')
    expect(rows[2]).toHaveTextContent('+$50,000')
    expect(within(rows[0]).getByRole('link')).toHaveAttribute(
      'href',
      '/?entry=t1',
    )
  })

  it('「記一筆」開啟全域記帳面板（?entry=new）', async () => {
    const user = userEvent.setup()
    renderAt('/', '/', <HomePage />)
    await user.click(screen.getByRole('link', { name: '記一筆' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/?entry=new')
  })

  it('沒有交易時顯示空狀態', () => {
    m.useTransactions.mockReturnValue([])
    renderAt('/', '/', <HomePage />)
    expect(screen.getByText('還沒有任何記錄')).toBeInTheDocument()
  })

  it('未設定預算時顯示設定入口', () => {
    m.useBudgetStatus.mockReturnValue({
      month: '2026-12',
      budget: null,
      spent: 5750,
      remaining: null,
      ratio: null,
    })
    renderAt('/', '/', <HomePage />)
    expect(screen.getByRole('link', { name: /設定每月預算/ })).toHaveAttribute(
      'href',
      '/settings/budget',
    )
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('超支時顯示超支金額', () => {
    m.useBudgetStatus.mockReturnValue({
      month: '2026-12',
      budget: 5000,
      spent: 5750,
      remaining: -750,
      ratio: 1.15,
    })
    renderAt('/', '/', <HomePage />)
    expect(screen.getByText('超支 $750')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '100',
    )
  })

  it('超過 7 天未備份時顯示提醒條，連到備份頁', () => {
    m.useSettings.mockReturnValue({
      ...data.DEFAULT_SETTINGS,
      lastBackupAt: Date.now() - 8 * 24 * 60 * 60 * 1000,
    })
    renderAt('/', '/', <HomePage />)
    const banner = screen.getByRole('status')
    expect(banner).toHaveTextContent('已經 8 天沒有備份')
    expect(banner).toHaveAttribute('href', '/settings/backup')
  })

  it('最近備份過就不提醒', () => {
    renderAt('/', '/', <HomePage />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('資料層出錯時顯示錯誤而不是白畫面', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    m.useMonthSummary.mockImplementation(() => {
      throw new Error('資料庫壞了')
    })
    renderAt('/', '/', <HomePage />)
    expect(screen.getByRole('heading', { name: '首頁' })).toBeInTheDocument()
    expect(screen.getByText('無法載入資料')).toBeInTheDocument()
    expect(screen.getByText('資料庫壞了')).toBeInTheDocument()
  })
})

describe('報表', () => {
  it('數字與統計資料一致：收支、結餘、分類排行與佔比', async () => {
    renderAt('/reports', '/reports', <ReportsPage />)
    const summary = screen.getByRole('region', { name: '當月收支' })
    expect(summary).toHaveTextContent('收入$50,000')
    expect(summary).toHaveTextContent('支出$5,750')
    expect(summary).toHaveTextContent('結餘$44,250')
    expect(await screen.findByText('總支出')).toBeInTheDocument()

    const list = screen.getByRole('list')
    const rows = within(list).getAllByRole('listitem')
    // 排行列出全部 7 類（圓餅圖才合併）
    expect(rows).toHaveLength(7)
    expect(rows[0]).toHaveTextContent('餐飲')
    expect(rows[0]).toHaveTextContent('42% · 3 筆')
    expect(rows[0]).toHaveTextContent('$2,400')
    expect(rows[6]).toHaveTextContent('學習')
    expect(within(rows[0]).getByRole('link')).toHaveAttribute(
      'href',
      '/reports/category/food?month=2026-12',
    )
    const sum = EXPENSE_TOTALS.reduce((s, t) => s + t.total, 0)
    expect(sum).toBe(SUMMARY.expense)
  })

  it('切換收入', async () => {
    const user = userEvent.setup()
    renderAt('/reports', '/reports', <ReportsPage />)
    await user.click(screen.getByRole('radio', { name: '收入' }))
    expect(screen.getByTestId('location')).toHaveTextContent('kind=income')
    expect(m.useCategoryTotals).toHaveBeenLastCalledWith('2026-12', 'income')
    expect(await screen.findByText('總收入')).toBeInTheDocument()
    expect(screen.getByText('薪水')).toBeInTheDocument()
  })

  it('切換月份，無資料月份顯示空狀態；不能切到未來', async () => {
    const user = userEvent.setup()
    renderAt('/reports', '/reports', <ReportsPage />)
    expect(screen.getByRole('button', { name: '下個月' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: '上個月' }))
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/reports?month=2026-11',
    )
    expect(screen.getByText('2026 年 11 月')).toBeInTheDocument()
    expect(screen.getByText('這個月沒有收支記錄')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(m.useMonthlyTrend).toHaveBeenLastCalledWith('2026-11', 6)
  })

  it('近 6 個月都沒資料時顯示空狀態', () => {
    m.useMonthlyTrend.mockReturnValue(
      TREND.map((t) => ({ ...t, income: 0, expense: 0 })),
    )
    renderAt('/reports', '/reports', <ReportsPage />)
    expect(screen.getByText('近 6 個月沒有收支記錄')).toBeInTheDocument()
  })
})

describe('分類明細', () => {
  it('列出該分類當月交易與合計', () => {
    m.useTransactions.mockReturnValue(FOOD_TXS)
    renderAt(
      '/reports/category/food?month=2026-12',
      '/reports/category/:categoryId',
      <CategoryDetailPage />,
    )
    expect(m.useTransactions).toHaveBeenCalledWith({
      month: '2026-12',
      categoryIds: ['food'],
    })
    expect(screen.getByRole('heading', { name: '餐飲' })).toBeInTheDocument()
    const total = screen.getByRole('region', { name: '分類合計' })
    expect(total).toHaveTextContent('2026 年 12 月 · 3 筆')
    expect(total).toHaveTextContent('$2,400')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('link', { name: /報表/ })).toHaveAttribute(
      'href',
      '/reports?month=2026-12',
    )
  })

  it('沒有交易時顯示空狀態；找不到分類時提示', () => {
    m.useTransactions.mockReturnValue([])
    const { unmount } = renderAt(
      '/reports/category/food?month=2026-10',
      '/reports/category/:categoryId',
      <CategoryDetailPage />,
    )
    expect(screen.getByText('這個月沒有這個分類的記錄')).toBeInTheDocument()
    unmount()
    renderAt(
      '/reports/category/nope',
      '/reports/category/:categoryId',
      <CategoryDetailPage />,
    )
    expect(screen.getByText('找不到這個分類')).toBeInTheDocument()
  })
})

describe('預算設定', () => {
  it('顯示目前預算並可修改', async () => {
    const user = userEvent.setup()
    renderAt('/settings/budget', '/settings/budget', <BudgetSettingsPage />)
    const input = screen.getByLabelText('每月預算')
    expect(input).toHaveValue('20000')
    expect(screen.getByText('本月還剩 $14,250')).toBeInTheDocument()
    await user.clear(input)
    await user.type(input, '25,000')
    await user.click(screen.getByRole('button', { name: '儲存' }))
    expect(m.setMonthlyBudget).toHaveBeenCalledWith('2026-12', 25000)
    expect(await screen.findByText('已儲存')).toBeInTheDocument()
  })

  it('金額不合法時顯示錯誤且不儲存', async () => {
    const user = userEvent.setup()
    renderAt('/settings/budget', '/settings/budget', <BudgetSettingsPage />)
    const input = screen.getByLabelText('每月預算')
    for (const bad of ['0', 'abc', '12.5']) {
      await user.clear(input)
      await user.type(input, bad)
      await user.click(screen.getByRole('button', { name: '儲存' }))
      expect(screen.getByRole('alert')).toHaveTextContent(
        '請輸入大於 0 的整數金額',
      )
    }
    expect(m.setMonthlyBudget).not.toHaveBeenCalled()
  })

  it('可以取消每月預算', async () => {
    const user = userEvent.setup()
    renderAt('/settings/budget', '/settings/budget', <BudgetSettingsPage />)
    await user.click(screen.getByRole('button', { name: '取消每月預算' }))
    expect(m.setMonthlyBudget).toHaveBeenCalledWith('2026-12', null)
    expect(await screen.findByText('已取消每月預算')).toBeInTheDocument()
  })

  it('未設定時輸入框為空、沒有取消按鈕', () => {
    m.useBudgetStatus.mockReturnValue({
      month: '2026-12',
      budget: null,
      spent: 0,
      remaining: null,
      ratio: null,
    })
    renderAt('/settings/budget', '/settings/budget', <BudgetSettingsPage />)
    expect(screen.getByLabelText('每月預算')).toHaveValue('')
    expect(
      screen.queryByRole('button', { name: '取消每月預算' }),
    ).not.toBeInTheDocument()
  })
})
