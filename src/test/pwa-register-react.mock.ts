import { useState } from 'react'

/** 測試用：取代 vite-plugin-pwa 的 virtual:pwa-register/react。 */
export function useRegisterSW() {
  const needRefresh = useState(false)
  const offlineReady = useState(false)
  return {
    needRefresh,
    offlineReady,
    updateServiceWorker: async () => {},
  }
}
