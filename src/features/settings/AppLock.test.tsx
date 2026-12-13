import { render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as data from '../../data'
import { AppLock } from './AppLock'
import { isPinFlagSet, setPinFlag } from './lock'
import { hashPin } from './pin'
import { makeSettings } from './testData'

vi.mock('../../data', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../data')>()),
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
  clearAllData: vi.fn(),
  initDatabase: vi.fn(),
}))

const getSettings = vi.mocked(data.getSettings)

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  vi.mocked(data.updateSettings).mockResolvedValue(makeSettings())
})

async function withPin(pin: string) {
  const hashed = await hashPin(pin, 1000)
  getSettings.mockResolvedValue(makeSettings(hashed))
}

function renderApp() {
  return render(
    <AppLock>
      <button type="button">記一筆</button>
    </AppLock>,
  )
}

async function typePin(pin: string) {
  const user = userEvent.setup()
  for (const d of pin) await user.click(screen.getByRole('button', { name: d }))
}

describe('AppLock', () => {
  it('沒有設定 PIN 時直接顯示內容', async () => {
    getSettings.mockResolvedValue(makeSettings())
    renderApp()
    expect(screen.getByRole('button', { name: '記一筆' })).toBeInTheDocument()
    await waitFor(() => expect(getSettings).toHaveBeenCalled())
    expect(screen.queryByText('輸入 PIN 碼')).not.toBeInTheDocument()
  })

  it('資料層讀取失敗時不擋住使用者', async () => {
    getSettings.mockRejectedValue(new Error('x'))
    renderApp()
    expect(screen.getByRole('button', { name: '記一筆' })).toBeInTheDocument()
  })

  it('有 PIN 時一開啟就鎖定，輸錯顯示錯誤，輸對解鎖', async () => {
    await withPin('2580')
    setPinFlag(true)
    renderApp()
    expect(screen.getByText('輸入 PIN 碼')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '記一筆' }),
    ).not.toBeInTheDocument()

    await screen.findByText('解鎖「記帳」')
    await typePin('1111')
    expect(await screen.findByRole('alert')).toHaveTextContent('PIN 不正確')

    await typePin('2580')
    await waitFor(() =>
      expect(screen.queryByText('輸入 PIN 碼')).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('button', { name: '記一筆' })).toBeInTheDocument()
  })

  it('本機旗標遺失但資料層有 PIN 時，載入後鎖定', async () => {
    await withPin('1234')
    renderApp()
    expect(await screen.findByText('輸入 PIN 碼')).toBeInTheDocument()
    expect(isPinFlagSet()).toBe(true)
  })

  it('忘記 PIN 可以清除所有資料後重新開始', async () => {
    await withPin('1234')
    setPinFlag(true)
    renderApp()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: '忘記 PIN？' }))
    await user.click(screen.getByRole('button', { name: '清除所有資料…' }))
    await user.click(screen.getByRole('button', { name: '確定清除所有資料' }))
    await waitFor(() => expect(data.initDatabase).toHaveBeenCalled())
    expect(data.clearAllData).toHaveBeenCalled()
    expect(isPinFlagSet()).toBe(false)
    expect(
      await screen.findByRole('button', { name: '記一筆' }),
    ).toBeInTheDocument()
  })
})
