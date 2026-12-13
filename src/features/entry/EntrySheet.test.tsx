import { render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as data from '../../data'
import { EntrySheet } from './EntrySheet'
import { ACCOUNTS, CATEGORIES, expense } from './testFixtures'

vi.mock('../../data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../data')>()
  return {
    ...actual,
    useAccounts: vi.fn(),
    useCategories: vi.fn(),
    useTransactions: vi.fn(),
    useTransaction: vi.fn(),
    createTransaction: vi.fn(),
    updateTransaction: vi.fn(),
    deleteTransaction: vi.fn(),
  }
})

const mocked = vi.mocked(data)
const TX = expense('tx1', 'cash', 'drinks', { amount: 60 })

function Location() {
  const loc = useLocation()
  return <p data-testid="location">{loc.pathname + loc.search}</p>
}

function renderAt(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <Location />
              <EntrySheet />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

const location = () => screen.getByTestId('location').textContent

beforeEach(() => {
  vi.clearAllMocks()
  mocked.useAccounts.mockReturnValue(ACCOUNTS)
  mocked.useCategories.mockReturnValue(CATEGORIES)
  mocked.useTransactions.mockReturnValue([])
  mocked.useTransaction.mockImplementation((id) =>
    id === undefined ? undefined : id === TX.id ? TX : null,
  )
  mocked.createTransaction.mockResolvedValue(TX)
  mocked.updateTransaction.mockResolvedValue(TX)
  mocked.deleteTransaction.mockResolvedValue()
})

async function press(
  user: ReturnType<typeof userEvent.setup>,
  ...keys: string[]
) {
  const keypad = screen.getByRole('group', { name: '金額鍵盤' })
  for (const k of keys)
    await user.click(within(keypad).getByRole('button', { name: k }))
}

describe('EntrySheet', () => {
  it('沒有 entry 參數時不顯示，也不讀資料', () => {
    renderAt('/transactions')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(mocked.useAccounts).not.toHaveBeenCalled()
  })

  it('?entry=new：新增後關閉並移除參數', async () => {
    const user = renderAt('/transactions?entry=new&month=2026-12')
    expect(screen.getByRole('dialog', { name: '記一筆' })).toBeInTheDocument()
    await press(user, '9', '9', '儲存')
    expect(mocked.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'expense',
        amount: 99,
        categoryId: 'food',
      }),
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(location()).toBe('/transactions?month=2026-12')
  })

  it('?entry=<id>：編輯並儲存', async () => {
    const user = renderAt('/?entry=tx1')
    expect(screen.getByRole('dialog', { name: '編輯交易' })).toBeInTheDocument()
    await press(user, '0', '儲存')
    expect(mocked.updateTransaction).toHaveBeenCalledWith(
      'tx1',
      expect.objectContaining({ amount: 600, categoryId: 'drinks' }),
    )
    expect(location()).toBe('/')
  })

  it('編輯時可刪除', async () => {
    const user = renderAt('/?entry=tx1')
    await user.click(screen.getByRole('button', { name: '刪除這筆' }))
    await user.click(screen.getByRole('button', { name: '確定刪除這筆？' }))
    expect(mocked.deleteTransaction).toHaveBeenCalledWith('tx1')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('找不到交易時顯示訊息', () => {
    renderAt('/?entry=nope')
    expect(screen.getByRole('alert')).toHaveTextContent('找不到這筆交易')
  })

  it('資料載入中不顯示面板', () => {
    mocked.useAccounts.mockReturnValue(undefined)
    renderAt('/?entry=new')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('資料層出錯時顯示訊息，可關閉', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocked.useAccounts.mockImplementation(() => {
      throw new Error('資料層尚未實作')
    })
    const user = renderAt('/?entry=new')
    expect(screen.getByRole('alert')).toHaveTextContent('目前無法開啟記帳面板')
    await user.click(screen.getByRole('button', { name: '關閉' }))
    expect(location()).toBe('/')
  })
})
