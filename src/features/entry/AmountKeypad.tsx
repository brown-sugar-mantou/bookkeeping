import { cx } from '../../ui'
import type { KeypadKey } from './amountExpression'

type KeyDef = { key: KeypadKey; label: string; aria?: string }

const ROWS: KeyDef[][] = [
  [
    { key: '7', label: '7' },
    { key: '8', label: '8' },
    { key: '9', label: '9' },
    { key: 'backspace', label: '⌫', aria: '刪除一位' },
  ],
  [
    { key: '4', label: '4' },
    { key: '5', label: '5' },
    { key: '6', label: '6' },
    { key: '+', label: '+', aria: '加' },
  ],
  [
    { key: '1', label: '1' },
    { key: '2', label: '2' },
    { key: '3', label: '3' },
    { key: '-', label: '−', aria: '減' },
  ],
]

export type AmountKeypadProps = {
  onKey: (key: KeypadKey) => void
  onSave: () => void
  /** 幣別有小數位時顯示小數點，否則顯示「清除」 */
  allowDecimal: boolean
  saving?: boolean
}

const KEY_BASE =
  'flex min-h-12 min-w-11 items-center justify-center rounded-xl shadow-sm transition-opacity select-none active:opacity-60 focus-visible:outline-2 focus-visible:outline-brand'
const KEY_CLASS = cx(KEY_BASE, 'bg-surface text-title-2 font-medium text-fg')

/** 自訂金額鍵盤：不會彈出系統鍵盤，含加減與「儲存」。 */
export function AmountKeypad({
  onKey,
  onSave,
  allowDecimal,
  saving = false,
}: AmountKeypadProps) {
  const lastRow: KeyDef[] = [
    { key: '00', label: '00' },
    { key: '0', label: '0' },
    allowDecimal
      ? { key: '.', label: '.', aria: '小數點' }
      : { key: 'clear', label: 'C', aria: '清除金額' },
  ]
  const renderKey = ({ key, label, aria }: KeyDef) => (
    <button
      key={key}
      type="button"
      aria-label={aria}
      className={KEY_CLASS}
      onClick={() => onKey(key)}
    >
      {label}
    </button>
  )
  return (
    <div
      role="group"
      aria-label="金額鍵盤"
      className="grid grid-cols-4 gap-1.5 pt-0.5 pb-2"
    >
      {ROWS.flat().map(renderKey)}
      {lastRow.map(renderKey)}
      <button
        type="button"
        className={cx(
          KEY_BASE,
          'bg-brand text-headline text-on-brand disabled:opacity-40',
        )}
        disabled={saving}
        onClick={onSave}
      >
        儲存
      </button>
    </div>
  )
}
