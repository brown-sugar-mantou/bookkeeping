import { notImplemented } from './notImplemented'

export interface SampleDataOptions {
  /** 往前填幾個月（含本月），預設 6 */
  months?: number
  /** 平均每天幾筆，預設 3 */
  perDay?: number
  /** 亂數種子，相同種子產生相同資料，預設 1 */
  seed?: number
  /** 以這天為「今天」，預設真的今天 */
  today?: string
}

/**
 * 填入範例資料（開發與測試用）：建立幾個帳戶，產生支出、收入、轉帳與預算。
 * 會先呼叫 initDatabase()。回傳新增的交易筆數。
 */
export async function seedSampleData(
  options: SampleDataOptions = {},
): Promise<number> {
  notImplemented(options)
}
