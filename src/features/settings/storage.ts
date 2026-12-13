import { updateSettings } from '../../data'

/**
 * 請求瀏覽器永久儲存，降低 iOS 在空間不足時清除資料的機會。
 * 回傳是否已取得；瀏覽器不支援回傳 null。結果會寫入 settings.storagePersisted。
 */
export async function requestPersistentStorage(): Promise<boolean | null> {
  const storage = navigator.storage as StorageManager | undefined
  if (!storage?.persist) return null
  let persisted = (await storage.persisted?.()) ?? false
  if (!persisted) persisted = await storage.persist()
  await updateSettings({ storagePersisted: persisted })
  return persisted
}
