import { cx } from './cx'
import { formatAmount } from './format'

export type AmountKind = 'income' | 'expense' | 'transfer' | 'neutral'
export type AmountSize = 'sm' | 'md' | 'lg' | 'xl'

const KIND_COLOR: Record<AmountKind, string> = {
  income: 'text-income',
  expense: 'text-expense',
  transfer: 'text-transfer',
  neutral: 'text-fg',
}

const SIZE: Record<AmountSize, string> = {
  sm: 'text-subhead',
  md: 'text-body',
  lg: 'text-title-2 font-semibold',
  xl: 'text-large-title font-bold tracking-tight',
}

export type AmountProps = {
  /** 整數最小單位（TWD 為元、USD 為分）。收入與支出都傳正數，由 kind 決定正負號。 */
  value: number
  currency?: string
  /**
   * income：綠色「+$100」；expense：紅色「-$100」；transfer：藍色無正負號；
   * neutral（預設）：一般文字色，依數值本身顯示負號（例如結餘、帳戶餘額）。
   */
  kind?: AmountKind
  size?: AmountSize
  /** 隱藏收支的 +／- 號（例如已在「支出」標題下方） */
  unsigned?: boolean
  className?: string
}

/** 金額顯示：固定寬度數字、依收支上色。 */
export function Amount({
  value,
  currency = 'TWD',
  kind = 'neutral',
  size = 'md',
  unsigned = false,
  className,
}: AmountProps) {
  let minor = value
  let sign: 'auto' | 'exceptZero' | 'never' = 'auto'
  if (kind === 'income' || kind === 'expense') {
    minor = kind === 'expense' ? -Math.abs(value) : Math.abs(value)
    sign = unsigned ? 'never' : 'exceptZero'
  } else if (kind === 'transfer') {
    minor = Math.abs(value)
    sign = 'never'
  }
  const color =
    kind === 'neutral' && value < 0 ? 'text-expense' : KIND_COLOR[kind]

  return (
    <span
      className={cx('tabular whitespace-nowrap', color, SIZE[size], className)}
    >
      {formatAmount(minor, currency, { sign })}
    </span>
  )
}
