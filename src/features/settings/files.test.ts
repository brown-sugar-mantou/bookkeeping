import { afterEach, describe, expect, it, vi } from 'vitest'
import { fileTimestamp, isShareNotAllowed, saveFile } from './files'

const file = new File(['{}'], 'b.json', { type: 'application/json' })

function stubShare(share: () => Promise<void>) {
  Object.assign(navigator, { share: vi.fn(share), canShare: () => true })
}

afterEach(() => {
  // 移除測試用的假 Web Share
  Reflect.deleteProperty(navigator, 'share')
  Reflect.deleteProperty(navigator, 'canShare')
  vi.restoreAllMocks()
})

describe('saveFile', () => {
  it('支援 Web Share 時開啟分享選單', async () => {
    stubShare(() => Promise.resolve())
    expect(await saveFile(file)).toBe('shared')
    expect(navigator.share).toHaveBeenCalledWith({ files: [file] })
  })

  it('使用者關閉分享選單時回傳 cancelled', async () => {
    stubShare(() => Promise.reject(new DOMException('x', 'AbortError')))
    expect(await saveFile(file)).toBe('cancelled')
  })

  it('NotAllowedError 交給呼叫端處理', async () => {
    stubShare(() => Promise.reject(new DOMException('x', 'NotAllowedError')))
    const error = await saveFile(file).catch((e: unknown) => e)
    expect(isShareNotAllowed(error)).toBe(true)
  })

  it('不支援 Web Share 時改為下載', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})
    expect(await saveFile(file)).toBe('downloaded')
    expect(click).toHaveBeenCalled()
  })
})

it('檔名時間戳使用本機時間', () => {
  expect(fileTimestamp(new Date(2026, 0, 5, 9, 3))).toBe('2026-01-05-0903')
})
