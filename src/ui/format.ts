import { currencyDigits } from '../data/money'

export type SignDisplay = 'auto' | 'always' | 'never' | 'exceptZero'

export type FormatAmountOptions = {
  /** auto：只有負數有負號（預設）；exceptZero：正數加「+」；never：不顯示正負號。 */
  sign?: SignDisplay
  /** 是否顯示幣別符號，預設 true。 */
  symbol?: boolean
}

const cache = new Map<string, Intl.NumberFormat>()

function formatter(
  currency: string,
  sign: SignDisplay,
  symbol: boolean,
): Intl.NumberFormat {
  const key = `${currency}|${sign}|${symbol}`
  let f = cache.get(key)
  if (!f) {
    const digits = currencyDigits(currency)
    f = new Intl.NumberFormat('zh-TW', {
      ...(symbol
        ? { style: 'currency', currency, currencyDisplay: 'symbol' }
        : { style: 'decimal', useGrouping: true }),
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      signDisplay: sign,
    })
    cache.set(key, f)
  }
  return f
}

/**
 * 把「整數最小單位」的金額格式化成顯示文字。
 *
 * formatAmount(-1234, 'TWD') → "-$1,234"
 * formatAmount(123456, 'USD') → "US$1,234.56"
 */
export function formatAmount(
  minor: number,
  currency = 'TWD',
  { sign = 'auto', symbol = true }: FormatAmountOptions = {},
): string {
  if (!Number.isSafeInteger(minor)) {
    throw new RangeError(`金額必須是整數最小單位：${minor}`)
  }
  const digits = currencyDigits(currency)
  const major = digits === 0 ? minor : minor / 10 ** digits
  // 避免出現 "-$0"
  return formatter(currency, sign, symbol).format(major === 0 ? 0 : major)
}
