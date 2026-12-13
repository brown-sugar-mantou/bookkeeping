import { useId, useMemo, useState } from 'react'
import {
  currencyDigits,
  isDataError,
  type Account,
  type Category,
  type DataErrorCode,
  type Id,
  type NewTransactionInput,
  type Transaction,
  type TransactionType,
} from '../../data'
import {
  BottomSheet,
  Button,
  CategoryIcon,
  SegmentedControl,
  cx,
  formatAmount,
} from '../../ui'
import { AmountKeypad } from './AmountKeypad'
import {
  evaluateExpression,
  hasOperation,
  pressKey,
  type KeypadKey,
} from './amountExpression'
import {
  ENTRY_ERROR_MESSAGES,
  buildTransactionInput,
  createDraft,
  draftFromTransaction,
  orderCategoriesByRecent,
  recentCategoryIds,
  selectedCategoryId,
  type DraftContext,
  type EntryDraft,
} from './entryDraft'

const TYPE_OPTIONS = [
  { value: 'expense', label: '支出' },
  { value: 'income', label: '收入' },
  { value: 'transfer', label: '轉帳' },
] as const satisfies readonly { value: TransactionType; label: string }[]

const DATA_ERROR_MESSAGES: Partial<Record<DataErrorCode, string>> = {
  INVALID_AMOUNT: '金額必須大於 0',
  INVALID_DATE: '日期格式不正確',
  SAME_ACCOUNT: '轉出與轉入不能是同一個帳戶',
  CATEGORY_KIND_MISMATCH: '分類與收支類型不符',
  NOT_FOUND: '帳戶或分類已不存在，請重新選擇',
  ARCHIVED: '帳戶或分類已封存，請重新選擇',
}

function errorMessage(error: unknown): string {
  if (isDataError(error)) {
    return DATA_ERROR_MESSAGES[error.code] ?? error.message
  }
  return error instanceof Error ? `儲存失敗：${error.message}` : '儲存失敗'
}

export type EntryFormProps = {
  /** 所有帳戶（含封存，依 order 排序） */
  accounts: readonly Account[]
  /** 所有分類（含封存，依 order 排序） */
  categories: readonly Category[]
  /** 最近的交易（新到舊），用來決定預設帳戶與分類 */
  recent: readonly Transaction[]
  /** 有值時為編輯模式 */
  transaction?: Transaction
  onSubmit: (input: NewTransactionInput) => Promise<void>
  onDelete?: () => Promise<void>
  onClose: () => void
}

/** 記一筆／編輯交易的底部面板（畫面 4、5）。 */
export function EntryForm({
  accounts,
  categories,
  recent,
  transaction,
  onSubmit,
  onDelete,
  onClose,
}: EntryFormProps) {
  const ids = useId()

  // 封存的帳戶與分類不能新選，但編輯舊交易時保留原本的選項
  const ctx = useMemo<DraftContext>(() => {
    const keep = new Set<Id | null>(
      transaction
        ? [
            transaction.accountId,
            transaction.toAccountId,
            transaction.categoryId,
          ]
        : [],
    )
    return {
      accounts: accounts.filter((a) => !a.archived || keep.has(a.id)),
      categories: categories.filter((c) => !c.archived || keep.has(c.id)),
      recent,
    }
  }, [accounts, categories, recent, transaction])

  const [draft, setDraft] = useState<EntryDraft>(() =>
    transaction ? draftFromTransaction(transaction, ctx) : createDraft(ctx),
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const update = (patch: Partial<EntryDraft>) => {
    setDraft((d) => ({ ...d, ...patch }))
    setError(null)
  }

  const account = ctx.accounts.find((a) => a.id === draft.accountId)
  const currency = account?.currency ?? transaction?.currency ?? 'TWD'
  const amount = evaluateExpression(draft.expr, currency)

  const kind = draft.type === 'transfer' ? null : draft.type
  const gridCategories = useMemo(
    () =>
      kind
        ? orderCategoriesByRecent(
            ctx.categories.filter((c) => c.kind === kind),
            recentCategoryIds(recent, kind),
          )
        : [],
    [ctx.categories, recent, kind],
  )
  const categoryId = selectedCategoryId(draft)

  const onKey = (key: KeypadKey) =>
    update({ expr: pressKey(draft.expr, key, currency) })

  async function save() {
    const result = buildTransactionInput(draft, currency)
    if (!result.ok) {
      setError(ENTRY_ERROR_MESSAGES[result.error])
      return
    }
    setSaving(true)
    try {
      await onSubmit(result.input)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!onDelete) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    setSaving(true)
    try {
      await onDelete()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const amountColor =
    draft.type === 'expense'
      ? 'text-expense'
      : draft.type === 'income'
        ? 'text-income'
        : 'text-transfer'

  const fieldClass =
    'min-h-11 min-w-0 rounded-lg bg-fill px-3 text-callout text-fg'

  const accountSelect = (
    id: string,
    label: string,
    value: Id | null,
    onChange: (id: Id) => void,
  ) => (
    <>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className={cx(fieldClass, 'flex-1')}
      >
        {value === null && <option value="">{`${label}：請選擇`}</option>}
        {ctx.accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.icon ? `${a.icon} ` : ''}
            {a.name}
            {a.archived ? '（已封存）' : ''}
          </option>
        ))}
      </select>
    </>
  )

  // 帳戶、日期、備註與鍵盤固定在面板底部，分類格在上方捲動
  const footer = (
    <div className="flex flex-col gap-1.5 px-2 pt-2">
      {error && (
        <p role="alert" className="text-center text-subhead text-danger">
          {error}
        </p>
      )}
      <div className="flex items-center gap-1.5">
        {draft.type === 'transfer' ? (
          <>
            {accountSelect(
              `${ids}-from`,
              '轉出',
              draft.accountId,
              (accountId) =>
                // 選到與轉入相同的帳戶時兩邊對調，避免同帳戶轉帳
                update({
                  accountId,
                  toAccountId:
                    accountId === draft.toAccountId
                      ? draft.accountId
                      : draft.toAccountId,
                }),
            )}
            <span aria-hidden="true" className="text-muted">
              →
            </span>
            {accountSelect(
              `${ids}-to`,
              '轉入',
              draft.toAccountId,
              (toAccountId) =>
                update({
                  toAccountId,
                  accountId:
                    toAccountId === draft.accountId
                      ? draft.toAccountId
                      : draft.accountId,
                }),
            )}
          </>
        ) : (
          accountSelect(
            `${ids}-account`,
            '帳戶',
            draft.accountId,
            (accountId) => update({ accountId }),
          )
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <label htmlFor={`${ids}-date`} className="sr-only">
          日期
        </label>
        <input
          id={`${ids}-date`}
          type="date"
          required
          value={draft.date}
          onChange={(e) => update({ date: e.target.value })}
          className={cx(fieldClass, 'w-36 shrink-0 px-2')}
        />
        <label htmlFor={`${ids}-note`} className="sr-only">
          備註
        </label>
        <input
          id={`${ids}-note`}
          type="text"
          enterKeyHint="done"
          maxLength={200}
          placeholder="備註（選填）"
          value={draft.note}
          onChange={(e) => update({ note: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          className={cx(fieldClass, 'flex-1')}
        />
      </div>
      <AmountKeypad
        onKey={onKey}
        onSave={() => void save()}
        allowDecimal={currencyDigits(currency) > 0}
        saving={saving}
      />
    </div>
  )

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={transaction ? '編輯交易' : '記一筆'}
      footer={footer}
    >
      <div className="flex flex-col gap-2 pt-2 pb-3">
        <SegmentedControl
          label="交易類型"
          options={TYPE_OPTIONS}
          value={draft.type}
          onChange={(type) => update({ type })}
          className="mx-4"
        />

        <div className="px-4 text-right" aria-live="polite">
          <output
            aria-label="金額"
            className={cx(
              'tabular block text-large-title font-bold tracking-tight',
              amountColor,
            )}
          >
            {Number.isSafeInteger(amount)
              ? formatAmount(amount, currency)
              : draft.expr}
          </output>
          {hasOperation(draft.expr) && (
            <p className="tabular text-subhead text-muted">
              {draft.expr.replace(/-/g, '−')}
            </p>
          )}
        </div>

        {kind ? (
          <div
            role="group"
            aria-label="分類"
            className="grid grid-cols-4 gap-x-1 gap-y-2 px-3"
          >
            {gridCategories.map((c) => {
              const selected = c.id === categoryId
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    update(
                      kind === 'expense'
                        ? { expenseCategoryId: c.id }
                        : { incomeCategoryId: c.id },
                    )
                  }
                  className={cx(
                    'flex min-h-11 min-w-11 flex-col items-center gap-1 rounded-xl py-1.5 text-footnote',
                    'focus-visible:outline-2 focus-visible:outline-brand',
                    selected ? 'bg-fill font-semibold text-fg' : 'text-muted',
                  )}
                >
                  <CategoryIcon
                    icon={c.icon}
                    color={c.color}
                    size="lg"
                    className={cx(
                      selected && 'outline-2 outline-offset-2 outline-brand',
                    )}
                  />
                  <span className="max-w-full truncate">{c.name}</span>
                </button>
              )
            })}
            {gridCategories.length === 0 && (
              <p className="col-span-4 py-4 text-center text-subhead text-muted">
                沒有可用的分類，請先到「設定 → 分類」新增。
              </p>
            )}
          </div>
        ) : (
          <p className="px-4 py-2 text-center text-subhead text-muted">
            轉帳不算收入或支出，只在帳戶之間移動金額。
          </p>
        )}

        {onDelete && (
          <Button
            variant="danger"
            className="mx-4"
            disabled={saving}
            onClick={() => void remove()}
          >
            {confirmDelete ? '確定刪除這筆？' : '刪除這筆'}
          </Button>
        )}
      </div>
    </BottomSheet>
  )
}
