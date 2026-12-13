/*
 * 開啟記帳面板的網址約定（其他功能不必 import 這個資料夾，直接照約定加查詢參數即可）：
 *   新增：在目前路徑加 ?entry=new，例如 <Link to={{ search: '?entry=new' }}>
 *   編輯：?entry=<交易 id>，例如 navigate({ search: `?entry=${tx.id}` })
 */
export const ENTRY_PARAM = 'entry'
export const NEW_ENTRY = 'new'

export function entrySearch(transactionId?: string): string {
  return `?${ENTRY_PARAM}=${encodeURIComponent(transactionId ?? NEW_ENTRY)}`
}
