import { describe, expect, it } from 'vitest'
import { isIOS, isStandalone, shouldShowInstallGuide } from './standalone'

const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const MAC_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'

function fakeWindow({
  ua = IPHONE_UA,
  touch = 5,
  standalone = false,
  displayModeStandalone = false,
  dismissed = false,
} = {}): Window {
  const store = new Map<string, string>()
  if (dismissed) store.set('install-guide-dismissed', '1')
  return {
    navigator: { userAgent: ua, maxTouchPoints: touch, standalone },
    matchMedia: () => ({ matches: displayModeStandalone }),
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    },
  } as unknown as Window
}

describe('isIOS', () => {
  it('辨識 iPhone', () => {
    expect(isIOS(fakeWindow().navigator)).toBe(true)
  })
  it('辨識偽裝成 Mac 的 iPad', () => {
    expect(isIOS(fakeWindow({ ua: MAC_UA, touch: 5 }).navigator)).toBe(true)
  })
  it('桌機 Mac 不算 iOS', () => {
    expect(isIOS(fakeWindow({ ua: MAC_UA, touch: 0 }).navigator)).toBe(false)
  })
})

describe('isStandalone', () => {
  it('iOS 主畫面 app（navigator.standalone）', () => {
    expect(isStandalone(fakeWindow({ standalone: true }))).toBe(true)
  })
  it('display-mode: standalone', () => {
    expect(isStandalone(fakeWindow({ displayModeStandalone: true }))).toBe(true)
  })
  it('一般瀏覽器分頁', () => {
    expect(isStandalone(fakeWindow())).toBe(false)
  })
})

describe('shouldShowInstallGuide', () => {
  it('iOS Safari 分頁要顯示', () => {
    expect(shouldShowInstallGuide(fakeWindow())).toBe(true)
  })
  it('主畫面 app 不顯示', () => {
    expect(shouldShowInstallGuide(fakeWindow({ standalone: true }))).toBe(false)
  })
  it('桌機不顯示', () => {
    expect(shouldShowInstallGuide(fakeWindow({ ua: MAC_UA, touch: 0 }))).toBe(
      false,
    )
  })
  it('使用者選擇先在瀏覽器看看後不再顯示', () => {
    expect(shouldShowInstallGuide(fakeWindow({ dismissed: true }))).toBe(false)
  })
})
