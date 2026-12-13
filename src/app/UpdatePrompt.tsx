import { useRegisterSW } from 'virtual:pwa-register/react'

/** 有新版本時，在分頁列上方顯示「有新版本，點此更新」。 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // 回到 app 時檢查是否有新版本
      if (!registration) return
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registration.update()
      })
    },
  })

  if (!needRefresh) return null

  return (
    <div
      role="status"
      className="mx-3 mb-2 flex items-center justify-between gap-3 rounded-xl bg-teal-700 px-4 py-3 text-sm text-white shadow-lg"
    >
      <button
        type="button"
        className="min-h-11 flex-1 text-left font-medium"
        onClick={() => void updateServiceWorker(true)}
      >
        有新版本，點此更新
      </button>
      <button
        type="button"
        aria-label="稍後再說"
        className="min-h-11 min-w-11"
        onClick={() => setNeedRefresh(false)}
      >
        ✕
      </button>
    </div>
  )
}
