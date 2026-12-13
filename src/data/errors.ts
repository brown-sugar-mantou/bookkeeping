export type DataErrorCode =
  | 'NOT_FOUND'
  | 'INVALID_AMOUNT'
  | 'INVALID_DATE'
  | 'INVALID_NAME'
  | 'SAME_ACCOUNT'
  | 'CATEGORY_KIND_MISMATCH'
  | 'ARCHIVED'
  | 'LAST_ACCOUNT'
  | 'INVALID_BACKUP'
  | 'UNSUPPORTED_BACKUP_VERSION'

/** 資料層丟出的可預期錯誤；畫面可依 code 顯示對應訊息 */
export class DataError extends Error {
  readonly code: DataErrorCode

  constructor(code: DataErrorCode, message?: string) {
    super(message ?? code)
    // 不能叫 'DataError'：Dexie 會把同名錯誤轉成它自己的 Dexie.DataError
    this.name = 'BookkeepingDataError'
    this.code = code
  }
}

export function isDataError(
  error: unknown,
  code?: DataErrorCode,
): error is DataError {
  return (
    error instanceof DataError && (code === undefined || error.code === code)
  )
}
