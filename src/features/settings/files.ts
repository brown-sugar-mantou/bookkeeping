/*
 * 把檔案交給使用者保存：
 * - 支援 Web Share（iPhone Safari）：開啟分享選單，選「儲存到檔案」→ iCloud 雲端硬碟
 * - 不支援時改為下載
 */

export type SaveFileResult = 'shared' | 'downloaded' | 'cancelled'

type ShareNavigator = Navigator & {
  canShare?: (data: ShareData) => boolean
}

export function canShareFile(file: File): boolean {
  const nav = navigator as ShareNavigator
  try {
    return (
      typeof nav.share === 'function' &&
      typeof nav.canShare === 'function' &&
      nav.canShare({ files: [file] })
    )
  } catch {
    return false
  }
}

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.rel = 'noopener'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function isDomError(error: unknown, name: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === name
  )
}

/**
 * 分享或下載檔案。使用者關掉分享選單回傳 'cancelled'。
 * iOS 要求分享必須在點擊後很快發生；若因準備檔案太久而被拒，會丟出 NotAllowedError，
 * 呼叫端可再顯示一個按鈕讓使用者再點一次（見 isShareNotAllowed）。
 */
export async function saveFile(file: File): Promise<SaveFileResult> {
  if (canShareFile(file)) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (error) {
      if (isDomError(error, 'AbortError')) return 'cancelled'
      throw error
    }
  }
  downloadFile(file)
  return 'downloaded'
}

export function isShareNotAllowed(error: unknown): boolean {
  return isDomError(error, 'NotAllowedError')
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** 檔名用的本機時間，例如 '2026-12-13-0930' */
export function fileTimestamp(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`
}
