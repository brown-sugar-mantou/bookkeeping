import type { CurrencyCode, MinorUnits } from './types'

/** 幣別的小數位數（TWD 0、USD 2、JPY 0）；未知幣別預設 2 */
export function currencyDigits(currency: CurrencyCode): number {
  try {
    const digits = new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
    }).resolvedOptions().maximumFractionDigits
    // 新台幣實務上不用角、分
    return currency === 'TWD' ? 0 : (digits ?? 2)
  } catch {
    return 2
  }
}

/** 一般金額 → 整數最小單位（四捨五入）。toMinorUnits(12.34, 'USD') === 1234 */
export function toMinorUnits(
  major: number,
  currency: CurrencyCode,
): MinorUnits {
  const factor = 10 ** currencyDigits(currency)
  const minor = Math.round(major * factor)
  return Object.is(minor, -0) ? 0 : minor
}

/** 整數最小單位 → 一般金額。fromMinorUnits(1234, 'USD') === 12.34 */
export function fromMinorUnits(
  minor: MinorUnits,
  currency: CurrencyCode,
): number {
  return minor / 10 ** currencyDigits(currency)
}

/**
 * 解析使用者輸入的金額字串（可含千分位逗號與前後空白），回傳整數最小單位。
 * 格式不正確或小數位數超過幣別允許時回傳 null。
 * parseAmountInput('1,234', 'TWD') === 1234；parseAmountInput('1.5', 'USD') === 150
 */
export function parseAmountInput(
  text: string,
  currency: CurrencyCode,
): MinorUnits | null {
  const digits = currencyDigits(currency)
  const cleaned = text.trim().replace(/,/g, '')
  const match = /^(-)?(\d+)(?:\.(\d*))?$/.exec(cleaned)
  if (!match) return null
  const [, sign, whole, fraction = ''] = match
  if (fraction.length > digits) return null
  const minor = Number(whole + fraction.padEnd(digits, '0'))
  if (!Number.isSafeInteger(minor)) return null
  return sign && minor !== 0 ? -minor : minor
}

/** 是否為合法的交易金額：正的安全整數 */
export function isValidAmount(amount: MinorUnits): boolean {
  return Number.isSafeInteger(amount) && amount > 0
}
