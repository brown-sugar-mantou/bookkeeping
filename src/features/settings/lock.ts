/*
 * PIN 鎖定的同步狀態，存在 localStorage：
 * - 是否啟用 PIN：讓 app 一開啟就能先顯示鎖定畫面，不會先閃出資料
 *   （真正的 PIN 雜湊仍存在資料層 settings）
 * - 連續輸錯的暫停時間
 */

const ENABLED_KEY = 'bookkeeping:pin-enabled'
const LOCKOUT_KEY = 'bookkeeping:pin-lockout'

/** 連續輸錯幾次後暫停 */
export const MAX_ATTEMPTS = 5
/** 暫停多久（毫秒） */
export const LOCKOUT_MS = 30_000
/** 離開 app 超過多久再回來需要重新解鎖（毫秒） */
export const RELOCK_AFTER_MS = 60_000

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSet(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // 無痕模式等情況下忽略
  }
}

export function isPinFlagSet(): boolean {
  return safeGet(ENABLED_KEY) === '1'
}

export function setPinFlag(enabled: boolean): void {
  safeSet(ENABLED_KEY, enabled ? '1' : null)
}

interface LockoutState {
  failures: number
  until: number
}

export function getLockout(): LockoutState {
  try {
    const raw = safeGet(LOCKOUT_KEY)
    if (raw) return JSON.parse(raw) as LockoutState
  } catch {
    // 格式錯誤時視為沒有
  }
  return { failures: 0, until: 0 }
}

/** 記錄一次輸錯，回傳新的狀態 */
export function recordFailure(now = Date.now()): LockoutState {
  const prev = getLockout()
  const failures = prev.failures + 1
  const next =
    failures >= MAX_ATTEMPTS
      ? { failures: 0, until: now + LOCKOUT_MS }
      : { failures, until: prev.until }
  safeSet(LOCKOUT_KEY, JSON.stringify(next))
  return next
}

export function resetLockout(): void {
  safeSet(LOCKOUT_KEY, null)
}
