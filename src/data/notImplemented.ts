/** 介面 PR 用的佔位：實作 PR 合併後移除 */
export function notImplemented(...args: unknown[]): never {
  void args
  throw new Error('資料層尚未實作（T2 實作 PR 合併後可用）')
}
