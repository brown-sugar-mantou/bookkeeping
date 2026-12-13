import { render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as data from '../../data'
import { BackupPage } from './BackupPage'
import { makeBackup, makeSettings } from './testData'

vi.mock('../../data', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../data')>()),
  useSettings: vi.fn(),
  updateSettings: vi.fn(),
  exportBackup: vi.fn(),
  parseBackup: vi.fn(),
  restoreBackup: vi.fn(),
  listTransactions: vi.fn(),
  listAccounts: vi.fn(),
  listCategories: vi.fn(),
}))

const share = vi.fn<(data: ShareData) => Promise<void>>()

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  share.mockResolvedValue()
  Object.assign(navigator, { share, canShare: () => true })
  vi.mocked(data.useSettings).mockReturnValue(makeSettings())
  vi.mocked(data.updateSettings).mockResolvedValue(makeSettings())
  vi.mocked(data.exportBackup).mockResolvedValue(makeBackup())
  vi.mocked(data.parseBackup).mockImplementation((d) => d as data.BackupFile)
})

afterEach(() => {
  // 移除測試用的假 Web Share
  Reflect.deleteProperty(navigator, 'share')
  Reflect.deleteProperty(navigator, 'canShare')
})

function renderPage() {
  return render(
    <MemoryRouter>
      <BackupPage />
    </MemoryRouter>,
  )
}

function sharedFile(): File {
  return share.mock.calls.at(-1)![0].files![0]
}

describe('BackupPage', () => {
  it('從未備份時顯示提醒', () => {
    renderPage()
    expect(screen.getByText('從未備份')).toBeInTheDocument()
  })

  it('立即備份：分享 JSON 檔並記錄上次備份時間', async () => {
    renderPage()
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: '立即備份' }))
    await waitFor(() =>
      expect(data.updateSettings).toHaveBeenCalledWith({
        lastBackupAt: expect.any(Number),
      }),
    )
    const file = sharedFile()
    expect(file.name).toMatch(
      /^bookkeeping-backup-\d{4}-\d{2}-\d{2}-\d{4}\.json$/,
    )
    expect(JSON.parse(await file.text())).toEqual(makeBackup())
    expect(screen.getByRole('status')).toHaveTextContent('已備份')
  })

  it('關閉分享選單不算備份', async () => {
    share.mockRejectedValue(new DOMException('x', 'AbortError'))
    renderPage()
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: '立即備份' }))
    await waitFor(() => expect(share).toHaveBeenCalled())
    expect(data.updateSettings).not.toHaveBeenCalled()
  })

  it('iOS 拒絕延遲分享時，改顯示「儲存檔案」讓使用者再點一次', async () => {
    share.mockRejectedValueOnce(new DOMException('x', 'NotAllowedError'))
    renderPage()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: '立即備份' }))
    await user.click(await screen.findByRole('button', { name: '儲存檔案' }))
    await waitFor(() => expect(data.updateSettings).toHaveBeenCalled())
    expect(share).toHaveBeenCalledTimes(2)
  })

  it('還原：選檔後預覽、先自動留一份目前資料再合併還原', async () => {
    const backup = makeBackup({ exportedAt: 123 })
    vi.mocked(data.restoreBackup).mockResolvedValue({
      accounts: 2,
      categories: 20,
      transactions: 31,
      budgets: 1,
    })
    renderPage()
    const user = userEvent.setup()
    await user.upload(
      screen.getByLabelText('選擇備份檔'),
      new File([JSON.stringify(backup)], 'b.json', {
        type: 'application/json',
      }),
    )
    expect(
      await screen.findByRole('dialog', { name: '還原備份' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '合併還原' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      '還原完成：帳戶 2、分類 20、交易 31、預算 1',
    )
    expect(data.restoreBackup).toHaveBeenCalledWith(backup, 'merge')
    const exportOrder = vi.mocked(data.exportBackup).mock.invocationCallOrder[0]
    const restoreOrder = vi.mocked(data.restoreBackup).mock
      .invocationCallOrder[0]
    expect(exportOrder).toBeLessThan(restoreOrder)

    // 還原前的資料可以另存
    await user.click(screen.getByRole('button', { name: /儲存還原前的資料/ }))
    await waitFor(() => expect(share).toHaveBeenCalled())
    expect(sharedFile().name).toMatch(/^bookkeeping-before-restore-/)
  })

  it('取代全部模式', async () => {
    vi.mocked(data.restoreBackup).mockResolvedValue({
      accounts: 0,
      categories: 0,
      transactions: 0,
      budgets: 0,
    })
    renderPage()
    const user = userEvent.setup()
    await user.upload(
      screen.getByLabelText('選擇備份檔'),
      new File([JSON.stringify(makeBackup())], 'b.json'),
    )
    await user.click(await screen.findByRole('radio', { name: '取代全部' }))
    await user.click(screen.getByRole('button', { name: '清空並還原' }))
    await waitFor(() =>
      expect(data.restoreBackup).toHaveBeenCalledWith(makeBackup(), 'replace'),
    )
  })

  it('不是 JSON 的檔案顯示錯誤', async () => {
    renderPage()
    await userEvent
      .setup({ applyAccept: false })
      .upload(screen.getByLabelText('選擇備份檔'), new File(['hello'], 'a.txt'))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '不是記帳的備份檔',
    )
    expect(data.restoreBackup).not.toHaveBeenCalled()
  })

  it('較新版本的備份檔提示先更新 app', async () => {
    vi.mocked(data.parseBackup).mockImplementation(() => {
      throw new data.DataError('UNSUPPORTED_BACKUP_VERSION')
    })
    renderPage()
    await userEvent
      .setup()
      .upload(
        screen.getByLabelText('選擇備份檔'),
        new File(['{}'], 'b.json', { type: 'application/json' }),
      )
    expect(await screen.findByRole('alert')).toHaveTextContent('請先更新 app')
  })

  it('匯出 CSV', async () => {
    vi.mocked(data.listTransactions).mockResolvedValue([])
    vi.mocked(data.listAccounts).mockResolvedValue([])
    vi.mocked(data.listCategories).mockResolvedValue([])
    renderPage()
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: '匯出 CSV' }))
    await waitFor(() => expect(share).toHaveBeenCalled())
    const file = sharedFile()
    expect(file.name).toMatch(/^bookkeeping-transactions-.*\.csv$/)
    expect(file.type).toContain('text/csv')
    expect(data.listAccounts).toHaveBeenCalledWith({ includeArchived: true })
    expect(data.updateSettings).not.toHaveBeenCalled()
  })
})
