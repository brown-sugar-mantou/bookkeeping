import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { getSettings } from '../../data'
import { isPinFlagSet, RELOCK_AFTER_MS, setPinFlag } from './lock'
import { LockScreen } from './LockScreen'
import { requestPersistentStorage } from './storage'

/**
 * 包住整個 app：
 * - 有設定 PIN 時，啟動與離開超過 1 分鐘再回來會顯示鎖定畫面
 * - 啟動時請求瀏覽器永久儲存
 * 鎖定時內容仍保留（例如記到一半的交易），只是被蓋住且無法操作。
 */
export function AppLock({ children }: { children: ReactNode }) {
  const [locked, setLocked] = useState(isPinFlagSet)
  const hiddenAt = useRef<number | null>(null)

  useEffect(() => {
    let cancelled = false
    // 同步 localStorage 的旗標與資料層裡真正的 PIN 設定
    getSettings()
      .then((s) => {
        if (cancelled) return
        const hasPin = Boolean(s.pinHash && s.pinSalt)
        if (hasPin !== isPinFlagSet()) {
          setPinFlag(hasPin)
          setLocked(hasPin)
        }
      })
      .catch(() => {})
    requestPersistentStorage().catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    function onVisibility() {
      if (document.visibilityState === 'hidden') {
        hiddenAt.current = Date.now()
      } else if (
        hiddenAt.current !== null &&
        Date.now() - hiddenAt.current >= RELOCK_AFTER_MS &&
        isPinFlagSet()
      ) {
        setLocked(true)
      }
      if (document.visibilityState === 'visible') hiddenAt.current = null
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const unlock = useCallback(() => setLocked(false), [])

  return (
    <>
      <div
        className="contents"
        inert={locked}
        aria-hidden={locked || undefined}
      >
        {children}
      </div>
      {locked && <LockScreen onUnlock={unlock} />}
    </>
  )
}
