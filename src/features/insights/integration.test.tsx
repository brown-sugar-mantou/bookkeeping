import { screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearAllData,
  getBudgetStatus,
  getCategoryTotals,
  getMonthSummary,
  listCategories,
  listTransactions,
  seedSampleData,
} from '../../data'
import { formatAmount } from '../../ui'
import { BudgetSettingsPage } from './BudgetSettingsPage'
import { HomePage } from './HomePage'
import { percentOf } from './pie'
import { ReportsPage } from './ReportsPage'
import { freezeToday, renderAt, stubResizeObserver } from './testUtils'

/*
 * 與真正的資料層（fake-indexeddb）一起跑：畫面數字要和 T2 統計函式的結果一致。
 */
describe('與資料層整合', () => {
  beforeEach(async () => {
    freezeToday()
    stubResizeObserver()
    await clearAllData()
    await seedSampleData({ today: '2026-12-13', months: 6, seed: 7 })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('報表的收支、分類排行與統計函式一致', async () => {
    const summary = await getMonthSummary('2026-12')
    const totals = await getCategoryTotals('2026-12', 'expense')
    const categories = new Map(
      (await listCategories({ includeArchived: true })).map((c) => [c.id, c]),
    )
    expect(summary.count).toBeGreaterThan(0)

    renderAt('/reports', '/reports', <ReportsPage />)
    const card = await screen.findByRole('region', { name: '當月收支' })
    expect(card).toHaveTextContent(`收入${formatAmount(summary.income)}`)
    expect(card).toHaveTextContent(`支出${formatAmount(summary.expense)}`)
    expect(card).toHaveTextContent(`結餘${formatAmount(summary.net)}`)

    const rows = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(rows).toHaveLength(totals.length)
    const sum = totals.reduce((s, t) => s + t.total, 0)
    expect(sum).toBe(summary.expense)
    totals.forEach((t, i) => {
      expect(rows[i]).toHaveTextContent(categories.get(t.categoryId)!.name)
      expect(rows[i]).toHaveTextContent(formatAmount(t.total))
      expect(rows[i]).toHaveTextContent(
        `${percentOf(t.total, sum)}% · ${t.count} 筆`,
      )
    })
  })

  it('首頁顯示本月摘要、預算與最近 5 筆', async () => {
    const summary = await getMonthSummary('2026-12')
    const budget = await getBudgetStatus('2026-12')
    const recent = await listTransactions({ limit: 5 })

    renderAt('/', '/', <HomePage />)
    const card = await screen.findByRole('region', { name: '本月摘要' })
    expect(card).toHaveTextContent(formatAmount(summary.expense))
    if (budget.budget != null) {
      expect(screen.getByRole('progressbar')).toBeInTheDocument()
    }
    await waitFor(() =>
      expect(
        within(screen.getByRole('list')).getAllByRole('listitem'),
      ).toHaveLength(Math.min(5, recent.length)),
    )
  })

  it('在預算設定頁儲存後，首頁讀得到新預算', async () => {
    const user = userEvent.setup()
    const { unmount } = renderAt(
      '/settings/budget',
      '/settings/budget',
      <BudgetSettingsPage />,
    )
    const input = await screen.findByLabelText('每月預算')
    await user.clear(input)
    await user.type(input, '12345')
    await user.click(screen.getByRole('button', { name: '儲存' }))
    await screen.findByText('已儲存')
    expect((await getBudgetStatus('2026-12')).budget).toBe(12345)
    unmount()

    renderAt('/', '/', <HomePage />)
    expect(await screen.findByText('預算 $12,345')).toBeInTheDocument()
  })

  it('沒有資料的月份顯示空狀態', async () => {
    renderAt('/reports?month=2025-01', '/reports', <ReportsPage />)
    expect(await screen.findByText('這個月沒有收支記錄')).toBeInTheDocument()
  })
})
