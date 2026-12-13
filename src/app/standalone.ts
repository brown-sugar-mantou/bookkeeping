/** 判斷目前是否以「加入主畫面」後的 app 模式開啟。 */
export function isStandalone(win: Window = window): boolean {
  const nav = win.navigator as Navigator & { standalone?: boolean }
  if (nav.standalone === true) return true
  return win.matchMedia?.('(display-mode: standalone)').matches ?? false
}

/** 判斷是否為 iPhone / iPad（含偽裝成 Mac 的 iPadOS Safari）。 */
export function isIOS(nav: Navigator = window.navigator): boolean {
  if (/iPhone|iPad|iPod/.test(nav.userAgent)) return true
  return /Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1
}

const DISMISS_KEY = 'install-guide-dismissed'

/**
 * 在 iOS Safari 分頁（不是主畫面 app）開啟時，先顯示安裝教學。
 * 主畫面 app 與 Safari 分頁的資料是分開的，所以要引導使用者從主畫面開啟。
 */
export function shouldShowInstallGuide(win: Window = window): boolean {
  if (isStandalone(win) || !isIOS(win.navigator)) return false
  try {
    return win.sessionStorage.getItem(DISMISS_KEY) !== '1'
  } catch {
    return true
  }
}

export function dismissInstallGuide(win: Window = window): void {
  try {
    win.sessionStorage.setItem(DISMISS_KEY, '1')
  } catch {
    // 隱私模式可能無法寫入，忽略即可
  }
}
