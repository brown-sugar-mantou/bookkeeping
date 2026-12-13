import { notImplemented } from './notImplemented'

/**
 * 開啟資料庫；第一次開啟時建立「現金」帳戶與內建分類。
 * 可重複呼叫，只會建立一次。app 啟動時呼叫一次即可。
 */
export async function initDatabase(): Promise<void> {
  notImplemented()
}

/** 清空所有資料表（還原「取代全部」與測試用）；不會重新建立預設資料 */
export async function clearAllData(): Promise<void> {
  notImplemented()
}
