/* 設定頁用的時間顯示與備份逾期判斷 */

export function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat('zh-TW', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(ts)
}

const DAY_MS = 24 * 60 * 60 * 1000

/** 「今天」「3 天前」 */
export function daysAgoLabel(ts: number, now = Date.now()): string {
  const days = Math.floor((now - ts) / DAY_MS)
  if (days <= 0) return '今天'
  if (days === 1) return '昨天'
  return `${days} 天前`
}

export function isBackupOverdue(
  lastBackupAt: number | null,
  reminderDays: number,
  now = Date.now(),
): boolean {
  return lastBackupAt === null || now - lastBackupAt >= reminderDays * DAY_MS
}
