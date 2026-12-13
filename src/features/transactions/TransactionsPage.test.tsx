import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Transaction, TransactionFilter } from '../../data'
import { accounts, categories, expense, income, transfer } from './testData'
import { TransactionsPage } from './TransactionsPage'

/*
 * 資料層實作（T2）完成前，以 mock 取代 hooks 與刪除／復原函式；
 * 其餘（日期、金額工具）用真的。
 */
const data = vi.hoisted(() => ({
  transactions: [] as Transaction[],
  lastFilter: undefined as TransactionFilter | undefined,
  deleteTransaction: vi.fn(async (id: string) => {
    void id
  }),
  restoreTransaction: vi.fn(async (id: string) => {
    void id
  }),
}))

vi.mock('../../data', async (importActual) => ({
  ...(await importActual<typeof import('../../data')>()),
  currentMonth: () => '2026-12',
  today: () => '2026-12-13',
  useTransactions: (filter: TransactionFilter) => {
    data.lastFilter = filter
    return data.transactions
  },
  useCategoryMap: () => new Map(categories.map((c) => [c.id, c])),
  useCategories: () => categories,
  useAccounts: () => accounts,
  deleteTransaction: data.deleteTransaction,
  restoreTransaction: data.restoreTransaction,
}))

function LocationProbe() {
  const location = useLocation()
  return <span data-testid="location">{location.search}</span>
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/transactions']}>
      <TransactionsPage />
      <LocationProbe />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  data.transactions = []
  data.lastFilter = undefined
  data.deleteTransaction.mockClear()
  data.restoreTransaction.mockClear()
})

describe('TransactionsPage', () => {
  it('依日分組，標題顯示每日小計，列顯示分類、備註與帳戶', () => {
    data.transactions = [
      expense('2026-12-13', 150, '午餐'),
      income('2026-12-13', 30000, ''),
      transfer('2026-12-12', 2000, ''),
    ]
    renderPage()
    expect(screen.getByRole('heading', { name: '明細' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: '2026年12月' }),
    ).toBeInTheDocument()
    expect(data.lastFilter).toEqual({ month: '2026-12' })

    const list = screen.getByRole('list', { name: '交易列表' })
    expect(list).toHaveTextContent('今天 · 12月13日 週日')
    expect(list).toHaveTextContent('昨天 · 12月12日 週六')
    expect(
      screen.getByRole('button', { name: '午餐 支出 $150' }),
    ).toHaveTextContent('午餐 · 現金')
    expect(
      screen.getByRole('button', { name: '轉帳 $2,000' }),
    ).toHaveTextContent('銀行 → 現金')
    expect(screen.getByText('3 筆')).toBeInTheDocument()
  })

  it('月份切換會改查詢條件', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: '上個月' }))
    expect(
      screen.getByRole('heading', { name: '2026年11月' }),
    ).toBeInTheDocument()
    expect(data.lastFilter).toEqual({ month: '2026-11' })
    await user.click(screen.getByRole('button', { name: '下個月' }))
    await user.click(screen.getByRole('button', { name: '下個月' }))
    expect(data.lastFilter).toEqual({ month: '2027-01' })
  })

  it('沒有資料時顯示空狀態，點「記一筆」開啟記帳面板', async () => {
    const user = userEvent.setup()
    renderPage()
    expect(screen.getByText('2026年12月還沒有記帳')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '記一筆' }))
    expect(screen.getByTestId('location')).toHaveTextContent('?entry=new')
  })

  it('搜尋備註會帶入條件，沒有結果時顯示提示並可清除', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.type(screen.getByRole('searchbox', { name: '搜尋備註' }), '咖啡')
    await vi.waitFor(() =>
      expect(data.lastFilter).toEqual({ month: '2026-12', search: '咖啡' }),
    )
    expect(screen.getByText('找不到符合的交易')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '清除搜尋與篩選' }))
    expect(screen.getByRole('searchbox', { name: '搜尋備註' })).toHaveValue('')
    await vi.waitFor(() =>
      expect(data.lastFilter).toEqual({ month: '2026-12' }),
    )
  })

  it('篩選面板：選類型、分類、帳戶與全部期間後套用', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: '篩選' }))
    const sheet = screen.getByRole('dialog', { name: '篩選' })
    await user.click(within(sheet).getByRole('button', { name: '支出' }))
    // 只選支出時不列收入分類
    expect(within(sheet).queryByRole('button', { name: /薪水/ })).toBeNull()
    await user.click(within(sheet).getByRole('button', { name: /餐飲/ }))
    await user.click(within(sheet).getByRole('button', { name: '銀行' }))
    await user.click(within(sheet).getByRole('radio', { name: '全部' }))
    await user.click(within(sheet).getByRole('button', { name: '套用' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(data.lastFilter).toEqual({
      types: ['expense'],
      categoryIds: ['food'],
      accountIds: ['bank'],
    })
    expect(
      screen.getByRole('button', { name: '篩選（已選 4 項）' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: '全部期間' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '改回依月份' }))
    expect(data.lastFilter).toEqual({
      month: '2026-12',
      types: ['expense'],
      categoryIds: ['food'],
      accountIds: ['bank'],
    })
  })

  it('篩選面板：自訂區間；改成只選轉帳會丟掉已選分類；取消不套用', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: '篩選' }))
    let sheet = screen.getByRole('dialog', { name: '篩選' })
    await user.click(within(sheet).getByRole('button', { name: /交通/ }))
    await user.click(within(sheet).getByRole('button', { name: '轉帳' }))
    expect(within(sheet).queryByRole('button', { name: /交通/ })).toBeNull()
    await user.click(within(sheet).getByRole('radio', { name: '自訂' }))
    fireEvent.change(within(sheet).getByLabelText('起日'), {
      target: { value: '2026-10-01' },
    })
    await user.click(within(sheet).getByRole('button', { name: '套用' }))
    expect(data.lastFilter).toEqual({ from: '2026-10-01', types: ['transfer'] })
    expect(
      screen.getByRole('heading', { name: '2026/10/01 – 今天' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^篩選/ }))
    sheet = screen.getByRole('dialog', { name: '篩選' })
    await user.click(within(sheet).getByRole('button', { name: '全部清除' }))
    await user.click(within(sheet).getByRole('button', { name: '取消' }))
    expect(data.lastFilter).toEqual({ from: '2026-10-01', types: ['transfer'] })
  })

  it('點交易開啟編輯（?entry=<id>）', async () => {
    const user = userEvent.setup()
    const t = expense('2026-12-13', 150, '午餐')
    data.transactions = [t]
    renderPage()
    await user.click(screen.getByRole('button', { name: '午餐 支出 $150' }))
    expect(screen.getByTestId('location')).toHaveTextContent(`?entry=${t.id}`)
  })

  it('左滑露出刪除，刪除後可復原', async () => {
    const user = userEvent.setup()
    const t = expense('2026-12-13', 150, '午餐')
    data.transactions = [t]
    renderPage()
    const content = screen.getAllByTestId('swipe-content')[0]
    fireEvent.pointerDown(content, { pointerId: 1, clientX: 300, clientY: 10 })
    fireEvent.pointerMove(content, { pointerId: 1, clientX: 250, clientY: 12 })
    fireEvent.pointerMove(content, { pointerId: 1, clientX: 200, clientY: 12 })
    fireEvent.pointerUp(content, { pointerId: 1, clientX: 200, clientY: 12 })
    const del = screen.getByRole('button', { name: '刪除 午餐 支出 $150' })
    expect(del).toHaveAttribute('tabindex', '0')

    await user.click(del)
    expect(data.deleteTransaction).toHaveBeenCalledWith(t.id)
    expect(await screen.findByRole('status')).toHaveTextContent(
      '已刪除 午餐 支出 $150',
    )
    await user.click(screen.getByRole('button', { name: '復原' }))
    expect(data.restoreTransaction).toHaveBeenCalledWith(t.id)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('一路滑到底直接刪除；復原提示 5 秒後消失', async () => {
    vi.useFakeTimers()
    try {
      const t = expense('2026-12-13', 150, '午餐')
      data.transactions = [t]
      renderPage()
      const content = screen.getAllByTestId('swipe-content')[0]
      fireEvent.pointerDown(content, {
        pointerId: 1,
        clientX: 370,
        clientY: 10,
      })
      fireEvent.pointerMove(content, {
        pointerId: 1,
        clientX: 300,
        clientY: 10,
      })
      fireEvent.pointerMove(content, { pointerId: 1, clientX: 20, clientY: 10 })
      fireEvent.pointerUp(content, { pointerId: 1, clientX: 20, clientY: 10 })
      await act(async () => {})
      expect(data.deleteTransaction).toHaveBeenCalledWith(t.id)
      expect(screen.getByRole('status')).toBeInTheDocument()
      await act(async () => {
        vi.advanceTimersByTime(5000)
      })
      expect(screen.queryByRole('status')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('垂直移動不會觸發左滑', () => {
    data.transactions = [expense('2026-12-13', 150, '午餐')]
    renderPage()
    const content = screen.getAllByTestId('swipe-content')[0]
    fireEvent.pointerDown(content, { pointerId: 1, clientX: 300, clientY: 10 })
    fireEvent.pointerMove(content, { pointerId: 1, clientX: 280, clientY: 80 })
    fireEvent.pointerUp(content, { pointerId: 1, clientX: 200, clientY: 90 })
    expect(
      screen.getByRole('button', { name: '刪除 午餐 支出 $150' }),
    ).toHaveAttribute('tabindex', '-1')
  })

  it('資料層出錯時顯示訊息而不是整頁空白', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    data.transactions = null as unknown as Transaction[]
    renderPage()
    expect(screen.getByRole('heading', { name: '明細' })).toBeInTheDocument()
    expect(screen.getByText('無法載入明細')).toBeInTheDocument()
    vi.mocked(console.error).mockRestore()
  })
})
