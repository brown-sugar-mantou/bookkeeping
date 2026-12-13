import { render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as data from '../../data'
import { isPinFlagSet } from './lock'
import { hashPin, verifyPin } from './pin'
import { SecurityPage } from './SecurityPage'
import { makeSettings } from './testData'

vi.mock('../../data', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../data')>()),
  useSettings: vi.fn(),
  updateSettings: vi.fn(),
}))

const updateSettings = vi.mocked(data.updateSettings)

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  updateSettings.mockResolvedValue(makeSettings())
})

function renderPage() {
  return render(
    <MemoryRouter>
      <SecurityPage />
    </MemoryRouter>,
  )
}

async function typePin(pin: string) {
  const user = userEvent.setup()
  for (const d of pin) await user.click(screen.getByRole('button', { name: d }))
}

describe('SecurityPage', () => {
  it('設定新的 PIN：輸入兩次相同才儲存雜湊', async () => {
    vi.mocked(data.useSettings).mockReturnValue(makeSettings())
    renderPage()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: '開啟 PIN 碼' }))

    await typePin('1234')
    await user.click(screen.getByRole('button', { name: '確定' }))
    await typePin('9999')
    expect(await screen.findByRole('alert')).toHaveTextContent('兩次輸入不一樣')
    expect(updateSettings).not.toHaveBeenCalled()

    await typePin('123456')
    await user.click(screen.getByRole('button', { name: '確定' }))
    await typePin('123456')
    expect(await screen.findByRole('status')).toHaveTextContent('已設定 PIN 碼')

    const saved = updateSettings.mock.calls[0][0]
    expect(saved.pinHash).toBeTruthy()
    expect(saved.pinHash).not.toContain('123456')
    expect(await verifyPin('123456', saved.pinHash!, saved.pinSalt!)).toBe(true)
    expect(isPinFlagSet()).toBe(true)
  })

  it('關閉 PIN 前需要輸入目前的 PIN', async () => {
    vi.mocked(data.useSettings).mockReturnValue(
      makeSettings(await hashPin('4321', 1000)),
    )
    renderPage()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: '關閉 PIN 碼' }))
    await typePin('0000')
    expect(await screen.findByRole('alert')).toHaveTextContent('PIN 不正確')
    await typePin('4321')
    await waitFor(() =>
      expect(updateSettings).toHaveBeenCalledWith({
        pinHash: null,
        pinSalt: null,
      }),
    )
    expect(isPinFlagSet()).toBe(false)
  })
})
