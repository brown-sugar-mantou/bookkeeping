import { Component, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
  useAccounts,
  useCategories,
  useTransaction,
  useTransactions,
} from '../../data'
import { BottomSheet } from '../../ui'
import { EntryForm } from './EntryForm'
import { ENTRY_PARAM, NEW_ENTRY } from './entryLink'

/** 決定預設帳戶與「最近使用」分類時參考的交易筆數 */
const RECENT_LIMIT = 50

/**
 * 全域記帳面板：網址帶有 ?entry=new 時開啟新增，?entry=<交易 id> 時開啟編輯。
 * 放在 app/Layout 裡，任何分頁都能用連結打開，關閉時移除參數。
 */
export function EntrySheet() {
  const [params, setParams] = useSearchParams()
  const entry = params.get(ENTRY_PARAM)
  if (!entry) return null

  const close = () =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete(ENTRY_PARAM)
        return next
      },
      { replace: true },
    )

  return (
    <EntryErrorBoundary key={entry} onClose={close}>
      <EntrySheetContent entry={entry} onClose={close} />
    </EntryErrorBoundary>
  )
}

function EntrySheetContent({
  entry,
  onClose,
}: {
  entry: string
  onClose: () => void
}) {
  const editingId = entry === NEW_ENTRY ? undefined : entry
  const accounts = useAccounts({ includeArchived: true })
  const categories = useCategories({ includeArchived: true })
  const recent = useTransactions({ limit: RECENT_LIMIT })
  const transaction = useTransaction(editingId)

  const loading =
    !accounts ||
    !categories ||
    !recent ||
    (editingId && transaction === undefined)
  if (loading) return null

  if (editingId && (!transaction || transaction.deletedAt !== null)) {
    return (
      <MessageSheet title="編輯交易" onClose={onClose}>
        找不到這筆交易，可能已被刪除。
      </MessageSheet>
    )
  }

  const editing = editingId ? (transaction ?? undefined) : undefined
  return (
    <EntryForm
      accounts={accounts}
      categories={categories}
      recent={recent}
      transaction={editing}
      onClose={onClose}
      onSubmit={async (input) => {
        if (editing) await updateTransaction(editing.id, input)
        else await createTransaction(input)
        onClose()
      }}
      onDelete={
        editing
          ? async () => {
              await deleteTransaction(editing.id)
              onClose()
            }
          : undefined
      }
    />
  )
}

function MessageSheet({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <BottomSheet open title={title} onClose={onClose}>
      <p role="alert" className="px-4 py-6 text-center text-body text-muted">
        {children}
      </p>
    </BottomSheet>
  )
}

type BoundaryProps = { onClose: () => void; children: ReactNode }

/** 資料層出錯（例如尚未實作或資料庫無法開啟）時，顯示訊息而不是讓整個 app 當掉 */
class EntryErrorBoundary extends Component<BoundaryProps, { error: unknown }> {
  state = { error: null as unknown }

  static getDerivedStateFromError(error: unknown) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <MessageSheet title="記一筆" onClose={this.props.onClose}>
          目前無法開啟記帳面板，請稍後再試。
        </MessageSheet>
      )
    }
    return this.props.children
  }
}
