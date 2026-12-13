import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  archiveAccount,
  createAccount,
  currencyDigits,
  fromMinorUnits,
  parseAmountInput,
  updateAccount,
} from '../../data'
import type { Account, AccountType, CategoryColor } from '../../data'
import { BottomSheet, Button, SegmentedControl } from '../../ui'
import { TextField } from './Field'
import { errorMessage } from './messages'
import {
  ACCOUNT_ICON_OPTIONS,
  ACCOUNT_TYPE_ICONS,
  ACCOUNT_TYPE_LABELS,
  ACCOUNT_TYPES,
} from './palette'
import { ColorPicker, IconPicker } from './Pickers'

const DEFAULT_CURRENCY = 'TWD'

const TYPE_OPTIONS = ACCOUNT_TYPES.map((value) => ({
  value,
  label: ACCOUNT_TYPE_LABELS[value],
}))

interface AccountFormProps {
  /** 不給為新增 */
  account?: Account
  /** 是否還能封存（最後一個未封存帳戶不可封存） */
  canArchive: boolean
  onClose: () => void
}

function initialBalanceText(account: Account | undefined): string {
  if (!account || account.initialBalance === 0) return ''
  return fromMinorUnits(
    Math.abs(account.initialBalance),
    account.currency,
  ).toFixed(currencyDigits(account.currency))
}

/** 新增／編輯帳戶的底部面板 */
export function AccountForm({
  account,
  canArchive,
  onClose,
}: AccountFormProps) {
  const currency = account?.currency ?? DEFAULT_CURRENCY
  const [name, setName] = useState(account?.name ?? '')
  const [type, setType] = useState<AccountType>(account?.type ?? 'bank')
  const [balanceText, setBalanceText] = useState(() =>
    initialBalanceText(account),
  )
  const [isDebt, setIsDebt] = useState((account?.initialBalance ?? 0) < 0)
  const [icon, setIcon] = useState<string | null>(account?.icon ?? null)
  const [color, setColor] = useState<CategoryColor | null>(
    account?.color ?? null,
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const formId = account ? `account-form-${account.id}` : 'account-form-new'

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('請輸入帳戶名稱')
      return
    }
    const amount = parseAmountInput(balanceText || '0', currency)
    if (amount === null || amount < 0) {
      setError('初始餘額格式不正確')
      return
    }
    const initialBalance = isDebt ? -amount : amount
    setSaving(true)
    setError(null)
    try {
      if (account) {
        await updateAccount(account.id, {
          name: trimmed,
          type,
          initialBalance,
          icon,
          color,
        })
      } else {
        await createAccount({
          name: trimmed,
          type,
          currency,
          initialBalance,
          icon,
          color,
        })
      }
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  async function onArchive() {
    if (!account) return
    setSaving(true)
    try {
      await archiveAccount(account.id)
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={account ? '編輯帳戶' : '新增帳戶'}
      action={
        <div className="flex items-center">
          <Button variant="plain" onClick={onClose}>
            取消
          </Button>
          <Button type="submit" form={formId} variant="plain" disabled={saving}>
            儲存
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        onSubmit={onSubmit}
        noValidate
        className="space-y-5 px-4 pt-2 pb-4"
      >
        <TextField
          label="名稱"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="例如：郵局、玉山信用卡"
          autoComplete="off"
          maxLength={30}
        />
        <div>
          <span className="mb-1.5 block text-footnote text-muted">類型</span>
          <SegmentedControl
            label="帳戶類型"
            options={TYPE_OPTIONS}
            value={type}
            onChange={setType}
          />
        </div>
        <div className="space-y-2">
          <TextField
            label={`初始餘額（${currency}）`}
            value={balanceText}
            onChange={(event) => setBalanceText(event.target.value)}
            inputMode="decimal"
            placeholder="0"
            autoComplete="off"
          />
          <label className="flex min-h-11 items-center gap-3 text-callout">
            <input
              type="checkbox"
              checked={isDebt}
              onChange={(event) => setIsDebt(event.target.checked)}
              className="size-5 accent-brand"
            />
            這是欠款（例如信用卡未繳金額）
          </label>
        </div>
        <IconPicker
          label="圖示"
          options={ACCOUNT_ICON_OPTIONS}
          value={icon}
          onChange={setIcon}
          defaultIcon={ACCOUNT_TYPE_ICONS[type]}
        />
        <ColorPicker label="顏色" value={color} onChange={setColor} allowNone />
        {error && (
          <p role="alert" className="text-subhead text-danger">
            {error}
          </p>
        )}
        {account && (
          <div className="space-y-1.5 pt-2">
            <Button
              variant="danger"
              block
              disabled={!canArchive || saving}
              onClick={onArchive}
            >
              封存帳戶
            </Button>
            <p className="text-footnote text-muted">
              {canArchive
                ? '封存後不會出現在記帳選單，舊交易照常顯示，之後可以取消封存。'
                : '至少要保留一個帳戶，所以無法封存。'}
            </p>
          </div>
        )}
      </form>
    </BottomSheet>
  )
}
