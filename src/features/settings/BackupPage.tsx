import { useRef, useState, type ChangeEvent } from 'react'
import {
  isDataError,
  listAccounts,
  listCategories,
  listTransactions,
  useSettings,
} from '../../data'
import type { BackupFile, RestoreMode, RestoreResult } from '../../data'
import {
  BottomSheet,
  Button,
  ListGroup,
  ListRow,
  SegmentedControl,
} from '../../ui'
import {
  createBackupFile,
  loadPreRestoreSnapshot,
  markBackedUp,
  readBackupFile,
  restoreWithSnapshot,
  type PreRestoreSnapshot,
} from './backupActions'
import { buildTransactionsCsv } from './csv'
import { fileTimestamp, isShareNotAllowed, saveFile } from './files'
import { requestPersistentStorage } from './storage'
import { SubPage } from './SubPage'
import { daysAgoLabel, formatDateTime, isBackupOverdue } from './time'

type Status = { kind: 'ok' | 'error'; text: string } | null

const MODE_OPTIONS = [
  { value: 'merge', label: '合併' },
  { value: 'replace', label: '取代全部' },
] as const

function errorText(error: unknown): string {
  if (isDataError(error, 'INVALID_BACKUP'))
    return '這不是記帳的備份檔，或檔案已損毀。'
  if (isDataError(error, 'UNSUPPORTED_BACKUP_VERSION'))
    return '這個備份檔來自較新版本的 app，請先更新 app 再還原。'
  return `發生錯誤：${error instanceof Error ? error.message : String(error)}`
}

function countLabel(r: RestoreResult): string {
  return `帳戶 ${r.accounts}、分類 ${r.categories}、交易 ${r.transactions}、預算 ${r.budgets}`
}

/** 備份與匯出（畫面 12） */
export function BackupPage() {
  const settings = useSettings()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status>(null)
  /** iOS 拒絕延遲的分享時，留著檔案讓使用者再點一次 */
  const [pending, setPending] = useState<{
    file: File
    isBackup: boolean
  } | null>(null)
  const [candidate, setCandidate] = useState<BackupFile | null>(null)
  const [mode, setMode] = useState<RestoreMode>('merge')
  const [snapshot, setSnapshot] = useState<PreRestoreSnapshot | null>(
    loadPreRestoreSnapshot,
  )
  const fileInput = useRef<HTMLInputElement>(null)

  async function deliver(file: File, isBackup: boolean) {
    try {
      const result = await saveFile(file)
      setPending(null)
      if (result === 'cancelled') {
        setStatus(null)
        return
      }
      if (isBackup) {
        await markBackedUp()
        setStatus({
          kind: 'ok',
          text:
            result === 'shared'
              ? '已備份。請確認檔案存到「檔案」app 的 iCloud 雲端硬碟。'
              : '已下載備份檔。',
        })
      } else {
        setStatus({ kind: 'ok', text: `已匯出 ${file.name}` })
      }
    } catch (error) {
      if (isShareNotAllowed(error)) {
        setPending({ file, isBackup })
        setStatus({ kind: 'ok', text: '檔案已準備好，請點「儲存檔案」。' })
      } else {
        setStatus({ kind: 'error', text: errorText(error) })
      }
    }
  }

  async function run(task: () => Promise<void>) {
    setBusy(true)
    setStatus(null)
    try {
      await task()
    } catch (error) {
      setStatus({ kind: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }

  const backup = () => run(async () => deliver(await createBackupFile(), true))

  const exportCsv = () =>
    run(async () => {
      const [transactions, accounts, categories] = await Promise.all([
        listTransactions(),
        listAccounts({ includeArchived: true }),
        listCategories({ includeArchived: true }),
      ])
      const csv = buildTransactionsCsv(transactions, accounts, categories)
      const file = new File(
        [csv],
        `bookkeeping-transactions-${fileTimestamp()}.csv`,
        {
          type: 'text/csv;charset=utf-8',
        },
      )
      await deliver(file, false)
    })

  async function onPickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    await run(async () => {
      setCandidate(await readBackupFile(file))
      setMode('merge')
    })
  }

  const restore = () =>
    run(async () => {
      if (!candidate) return
      const restored = await restoreWithSnapshot(candidate, mode)
      setCandidate(null)
      setSnapshot(restored.snapshot)
      setStatus({
        kind: 'ok',
        text: `還原完成：${countLabel(restored.result)}。`,
      })
    })

  const requestPersist = () =>
    run(async () => {
      const result = await requestPersistentStorage()
      setStatus(
        result === null
          ? { kind: 'error', text: '這個瀏覽器不支援永久儲存。' }
          : result
            ? { kind: 'ok', text: '已取得永久儲存。' }
            : {
                kind: 'error',
                text: '瀏覽器沒有同意。請從主畫面圖示開啟 app 後再試。',
              },
      )
    })

  const last = settings?.lastBackupAt ?? null
  const overdue =
    settings != null && isBackupOverdue(last, settings.backupReminderDays)
  const persisted = settings?.storagePersisted ?? null

  return (
    <SubPage title="備份與匯出">
      {status && (
        <p
          role={status.kind === 'error' ? 'alert' : 'status'}
          className={`mx-4 text-callout ${status.kind === 'error' ? 'text-danger' : 'text-brand'}`}
        >
          {status.text}
        </p>
      )}

      <ListGroup
        header="備份"
        footer="備份檔包含所有資料（PIN 碼除外）。在分享選單選「儲存到檔案」→「iCloud 雲端硬碟」，換手機或資料被清除時可以還原。"
      >
        <ListRow
          title="上次備份"
          trailing={
            settings === undefined ? (
              '…'
            ) : last === null ? (
              <span className="text-danger">從未備份</span>
            ) : (
              <span className={overdue ? 'text-danger' : undefined}>
                {daysAgoLabel(last)}
              </span>
            )
          }
          subtitle={last !== null ? formatDateTime(last) : undefined}
        />
        <li className="p-3">
          {pending ? (
            <Button
              block
              size="lg"
              onClick={() => void deliver(pending.file, pending.isBackup)}
            >
              儲存檔案
            </Button>
          ) : (
            <Button
              block
              size="lg"
              disabled={busy}
              onClick={() => void backup()}
            >
              立即備份
            </Button>
          )}
        </li>
      </ListGroup>

      <ListGroup
        header="還原"
        footer="還原前會自動把目前的資料留一份在這支手機上，還原錯了可以再還原回來。"
      >
        <ListRow
          title="從備份檔還原…"
          onClick={busy ? undefined : () => fileInput.current?.click()}
        />
        {snapshot && (
          <ListRow
            title="儲存還原前的資料"
            subtitle={formatDateTime(snapshot.savedAt)}
            onClick={() => void deliver(snapshot.file, false)}
          />
        )}
      </ListGroup>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        className="hidden"
        aria-label="選擇備份檔"
        onChange={(e) => void onPickFile(e)}
      />

      <ListGroup
        header="匯出"
        footer="CSV 可用 Excel 或 Numbers 開啟，適合整理或列印；不能用來還原。"
      >
        <ListRow
          title="匯出 CSV"
          onClick={busy ? undefined : () => void exportCsv()}
        />
      </ListGroup>

      <ListGroup
        header="永久儲存"
        footer="取得後 iOS 比較不會在空間不足時清除記帳資料。從主畫面圖示開啟 app 較容易取得。"
      >
        <ListRow
          title="狀態"
          trailing={
            persisted === true
              ? '已取得'
              : persisted === false
                ? '未取得'
                : '未請求'
          }
        />
        {persisted !== true && (
          <ListRow
            title="請求永久儲存"
            onClick={busy ? undefined : () => void requestPersist()}
          />
        )}
      </ListGroup>

      <BottomSheet
        open={candidate !== null}
        onClose={() => setCandidate(null)}
        title="還原備份"
      >
        {candidate && (
          <div className="space-y-4 px-4 pb-safe-4">
            <ListGroup className="mx-0">
              <ListRow
                title="備份時間"
                trailing={formatDateTime(candidate.exportedAt)}
              />
              <ListRow
                title="內容"
                subtitle={countLabel({
                  accounts: candidate.accounts.length,
                  categories: candidate.categories.length,
                  transactions: candidate.transactions.filter(
                    (t) => t.deletedAt === null,
                  ).length,
                  budgets: candidate.budgets.length,
                })}
              />
            </ListGroup>
            <SegmentedControl
              label="還原方式"
              options={MODE_OPTIONS}
              value={mode}
              onChange={setMode}
            />
            <p className="text-subhead text-muted">
              {mode === 'merge'
                ? '合併：保留手機上的資料，同一筆資料以較新的修改為準。'
                : '取代全部：清空手機上的資料，改成備份檔的內容。'}
            </p>
            <Button
              block
              size="lg"
              variant={mode === 'replace' ? 'danger' : 'primary'}
              disabled={busy}
              onClick={() => void restore()}
            >
              {mode === 'replace' ? '清空並還原' : '合併還原'}
            </Button>
          </div>
        )}
      </BottomSheet>
    </SubPage>
  )
}
