import { useEffect, useState } from 'react'
import { clearAllData, getSettings, initDatabase } from '../../data'
import { BottomSheet, Button } from '../../ui'
import {
  getLockout,
  MAX_ATTEMPTS,
  recordFailure,
  resetLockout,
  setPinFlag,
} from './lock'
import { pinLengthOf, verifyPin } from './pin'
import { PinPad, PinPadLink } from './PinPad'

type StoredPin = { pinHash: string; pinSalt: string }

/** 輸入 PIN 解鎖的全螢幕畫面（畫面 13） */
export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [stored, setStored] = useState<StoredPin | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [lockedUntil, setLockedUntil] = useState(() => getLockout().until)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [confirmWipe, setConfirmWipe] = useState(false)

  useEffect(() => {
    let cancelled = false
    getSettings()
      .then((s) => {
        if (cancelled) return
        if (s.pinHash && s.pinSalt) {
          setStored({ pinHash: s.pinHash, pinSalt: s.pinSalt })
        } else {
          setPinFlag(false)
          onUnlock()
        }
      })
      .catch(() => {
        // 讀不到設定時不擋住使用者（PIN 只防旁人偷看）
        if (!cancelled) onUnlock()
      })
    return () => {
      cancelled = true
    }
  }, [onUnlock])

  const waiting = lockedUntil > now
  useEffect(() => {
    if (!waiting) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [waiting])

  async function submit(pin: string) {
    if (!stored || waiting) return
    if (await verifyPin(pin, stored.pinHash, stored.pinSalt)) {
      resetLockout()
      onUnlock()
      return
    }
    const next = recordFailure()
    setNow(Date.now())
    setLockedUntil(next.until)
    setError(
      next.until > Date.now()
        ? null
        : `PIN 不正確，還可以再試 ${MAX_ATTEMPTS - next.failures} 次`,
    )
  }

  async function wipe() {
    try {
      await clearAllData()
      await initDatabase()
    } catch {
      setError('清除資料失敗，請重新開啟 app 再試一次')
      setForgotOpen(false)
      return
    }
    setPinFlag(false)
    resetLockout()
    setForgotOpen(false)
    onUnlock()
  }

  const seconds = Math.ceil((lockedUntil - now) / 1000)

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-bg pt-safe text-fg">
      <PinPad
        title="輸入 PIN 碼"
        message={stored ? '解鎖「記帳」' : '讀取中…'}
        error={waiting ? `輸錯太多次，請 ${seconds} 秒後再試` : error}
        length={stored ? (pinLengthOf(stored.pinHash) ?? undefined) : undefined}
        onSubmit={submit}
        disabled={!stored || waiting}
        footer={
          <PinPadLink onClick={() => setForgotOpen(true)}>
            忘記 PIN？
          </PinPadLink>
        }
      />
      <BottomSheet
        open={forgotOpen}
        onClose={() => {
          setForgotOpen(false)
          setConfirmWipe(false)
        }}
        title="忘記 PIN"
      >
        <div className="space-y-4 px-4 pb-safe-4 text-body">
          <p>
            PIN
            無法找回。唯一的方法是清除這台手機上的所有記帳資料，再從備份檔還原（設定
            → 備份與匯出 → 從備份還原）。
          </p>
          <p className="text-muted">
            還原備份後 PIN 不會一起還原，需要的話請重新設定。
          </p>
          {confirmWipe ? (
            <Button
              variant="danger"
              block
              size="lg"
              onClick={() => void wipe()}
            >
              確定清除所有資料
            </Button>
          ) : (
            <Button
              variant="danger"
              block
              size="lg"
              onClick={() => setConfirmWipe(true)}
            >
              清除所有資料…
            </Button>
          )}
        </div>
      </BottomSheet>
    </div>
  )
}
