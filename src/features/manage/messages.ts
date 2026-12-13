import { isDataError } from '../../data'

/** 把資料層錯誤轉成給使用者看的訊息 */
export function errorMessage(error: unknown): string {
  if (isDataError(error)) {
    switch (error.code) {
      case 'INVALID_NAME':
        return '請輸入名稱'
      case 'LAST_ACCOUNT':
        return '至少要保留一個帳戶'
      case 'NOT_FOUND':
        return '找不到這筆資料，可能已被刪除'
      case 'INVALID_AMOUNT':
        return '金額格式不正確'
    }
  }
  return '儲存失敗，請再試一次'
}
