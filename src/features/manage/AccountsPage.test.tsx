import { fireEvent, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as data from '../../data'
import { DataError } from '../../data'
import type { Account } from '../../data'
import { AccountsPage } from './AccountsPage'
import { makeAccount, renderPage } from './testUtils'

vi.mock('../../data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../data')>()
  return {
    ...actual,
    useAccounts: vi.fn(),
    useAccountBalances: vi.fn(),
    createAccount: vi.fn(),
    updateAccount: vi.fn(),
    archiveAccount: vi.fn(),
    unarchiveAccount: vi.fn(),
    reorderAccounts: vi.fn(),
  }
})

const mocked = vi.mocked(data)

let accounts: Account[]

beforeEach(() => {
  vi.clearAllMocks()
  accounts = [
    makeAccount({ id: 'cash', name: '現金', type: 'cash', order: 0 }),
    makeAccount({
      id: 'bank',
      name: '郵局',
      type: 'bank',
      order: 1,
      icon: '🐷',
    }),
    makeAccount({
      id: 'card',
      name: '玉山卡',
      type: 'credit',
      order: 2,
      initialBalance: -5000,
    }),
    makeAccount({ id: 'old', name: '舊帳戶', order: 3, archived: true }),
  ]
  mocked.useAccounts.mockImplementation(() => accounts)
  mocked.useAccountBalances.mockReturnValue({
    cash: 1200,
    bank: 30000,
    card: -5000,
    old: 50,
  })
  mocked.createAccount.mockResolvedValue(accounts[0])
  mocked.updateAccount.mockResolvedValue(accounts[0])
  mocked.archiveAccount.mockResolvedValue()
  mocked.unarchiveAccount.mockResolvedValue()
  mocked.reorderAccounts.mockResolvedValue()
})

function accountList() {
  return screen.getByRole('list', { name: '帳戶' })
}

describe('AccountsPage', () => {
  it('列出未封存帳戶、即時餘額與淨資產', () => {
    renderPage(<AccountsPage />)
    expect(mocked.useAccounts).toHaveBeenCalledWith({ includeArchived: true })
    const rows = within(accountList()).getAllByRole('listitem')
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringContaining('現金'),
      expect.stringContaining('郵局'),
      expect.stringContaining('玉山卡'),
    ])
    expect(rows[1]).toHaveTextContent('$30,000')
    expect(rows[2]).toHaveTextContent('-$5,000')
    // 1200 + 30000 − 5000，不含已封存
    expect(screen.getByText('淨資產').closest('li')).toHaveTextContent(
      '$26,200',
    )
    expect(screen.getByText('已封存（1）')).toBeInTheDocument()
  })

  it('新增帳戶：欠款存成負數', async () => {
    const user = userEvent.setup()
    renderPage(<AccountsPage />)
    await user.click(screen.getByRole('button', { name: '新增帳戶' }))
    const dialog = screen.getByRole('dialog', { name: '新增帳戶' })
    await user.type(within(dialog).getByLabelText('名稱'), ' 台新卡 ')
    await user.click(within(dialog).getByRole('radio', { name: '信用卡' }))
    await user.type(within(dialog).getByLabelText(/初始餘額/), '1,500')
    await user.click(within(dialog).getByLabelText(/這是欠款/))
    await user.click(within(dialog).getByRole('radio', { name: '👛' }))
    await user.click(within(dialog).getByRole('radio', { name: '紅' }))
    await user.click(within(dialog).getByRole('button', { name: '儲存' }))
    expect(mocked.createAccount).toHaveBeenCalledWith({
      name: '台新卡',
      type: 'credit',
      currency: 'TWD',
      initialBalance: -1500,
      icon: '👛',
      color: 'red',
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('名稱空白或金額錯誤時不儲存', async () => {
    const user = userEvent.setup()
    renderPage(<AccountsPage />)
    await user.click(screen.getByRole('button', { name: '新增帳戶' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: '儲存' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      '請輸入帳戶名稱',
    )
    await user.type(within(dialog).getByLabelText('名稱'), '錢包')
    await user.type(within(dialog).getByLabelText(/初始餘額/), '12.5')
    await user.click(within(dialog).getByRole('button', { name: '儲存' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      '初始餘額格式不正確',
    )
    expect(mocked.createAccount).not.toHaveBeenCalled()
  })

  it('編輯帳戶帶入原值並更新', async () => {
    const user = userEvent.setup()
    renderPage(<AccountsPage />)
    await user.click(
      within(accountList()).getByRole('button', { name: /^玉山卡/ }),
    )
    const dialog = screen.getByRole('dialog', { name: '編輯帳戶' })
    const name = within(dialog).getByLabelText('名稱')
    expect(name).toHaveValue('玉山卡')
    expect(within(dialog).getByLabelText(/初始餘額/)).toHaveValue('5000')
    expect(within(dialog).getByLabelText(/這是欠款/)).toBeChecked()
    await user.clear(name)
    await user.type(name, '玉山 Pi 卡')
    await user.click(within(dialog).getByRole('button', { name: '儲存' }))
    expect(mocked.updateAccount).toHaveBeenCalledWith('card', {
      name: '玉山 Pi 卡',
      type: 'credit',
      initialBalance: -5000,
      icon: null,
      color: null,
    })
  })

  it('封存帳戶', async () => {
    const user = userEvent.setup()
    renderPage(<AccountsPage />)
    await user.click(
      within(accountList()).getByRole('button', { name: /^郵局/ }),
    )
    await user.click(screen.getByRole('button', { name: '封存帳戶' }))
    expect(mocked.archiveAccount).toHaveBeenCalledWith('bank')
  })

  it('只剩一個未封存帳戶時不能封存', async () => {
    accounts = [makeAccount({ id: 'cash', name: '現金' })]
    const user = userEvent.setup()
    renderPage(<AccountsPage />)
    await user.click(
      within(accountList()).getByRole('button', { name: /^現金/ }),
    )
    expect(screen.getByRole('button', { name: '封存帳戶' })).toBeDisabled()
    expect(screen.getByText(/至少要保留一個帳戶/)).toBeInTheDocument()
  })

  it('資料層拒絕封存時顯示訊息', async () => {
    mocked.archiveAccount.mockRejectedValue(new DataError('LAST_ACCOUNT'))
    const user = userEvent.setup()
    renderPage(<AccountsPage />)
    await user.click(
      within(accountList()).getByRole('button', { name: /^郵局/ }),
    )
    await user.click(screen.getByRole('button', { name: '封存帳戶' }))
    expect(screen.getByRole('alert')).toHaveTextContent('至少要保留一個帳戶')
  })

  it('取消封存', async () => {
    const user = userEvent.setup()
    renderPage(<AccountsPage />)
    await user.click(screen.getByRole('button', { name: '取消封存「舊帳戶」' }))
    expect(mocked.unarchiveAccount).toHaveBeenCalledWith('old')
  })

  it('用鍵盤調整順序，並在資料更新前先顯示新順序', async () => {
    const user = userEvent.setup()
    renderPage(<AccountsPage />)
    screen.getByRole('button', { name: '調整「玉山卡」的順序' }).focus()
    await user.keyboard('{ArrowUp}')
    expect(mocked.reorderAccounts).toHaveBeenCalledWith([
      'cash',
      'card',
      'bank',
    ])
    const names = within(accountList())
      .getAllByRole('listitem')
      .map((r) => r.textContent)
    expect(names[1]).toContain('玉山卡')
  })

  it('拖曳把手調整順序（觸控）', () => {
    renderPage(<AccountsPage />)
    const rows = within(accountList()).getAllByRole('listitem')
    rows.forEach((row, i) => {
      row.getBoundingClientRect = () =>
        ({ top: i * 50, height: 50, bottom: i * 50 + 50 }) as DOMRect
    })
    const handle = screen.getByRole('button', { name: '調整「現金」的順序' })
    fireEvent.pointerDown(handle, { button: 0, clientY: 25, pointerId: 1 })
    fireEvent.pointerMove(handle, { clientY: 140, pointerId: 1 })
    fireEvent.pointerUp(handle, { clientY: 140, pointerId: 1 })
    expect(mocked.reorderAccounts).toHaveBeenCalledWith([
      'bank',
      'card',
      'cash',
    ])
  })

  it('載入中不顯示列表', () => {
    mocked.useAccounts.mockReturnValue(undefined)
    renderPage(<AccountsPage />)
    expect(screen.queryByRole('list', { name: '帳戶' })).not.toBeInTheDocument()
  })
})
