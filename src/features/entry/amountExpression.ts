import {
  currencyDigits,
  fromMinorUnits,
  parseAmountInput,
  type CurrencyCode,
  type MinorUnits,
} from '../../data'

/*
 * 金額鍵盤的算式：只含數字、小數點與加減號，例如 '120+35-5'。
 * 以字串保存使用者按下的內容，需要金額時再用 evaluateExpression 計算。
 */

export type KeypadKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '00'
  | '.'
  | '+'
  | '-'
  | 'backspace'
  | 'clear'

/** 每個數字最多幾位整數，避免超過安全整數 */
const MAX_INTEGER_DIGITS = 9

const isOperator = (ch: string | undefined) => ch === '+' || ch === '-'

/** 算式最後一個數字（運算子之後的部分） */
function lastOperand(expr: string): string {
  const match = /[^+-]*$/.exec(expr)
  return match ? match[0] : ''
}

/** 依按鍵更新算式；不合法的按鍵回傳原算式 */
export function pressKey(
  expr: string,
  key: KeypadKey,
  currency: CurrencyCode,
): string {
  if (key === 'clear') return ''
  if (key === 'backspace') return expr.slice(0, -1)

  if (key === '+' || key === '-') {
    if (expr === '') return expr
    // 連按運算子時取代前一個
    if (isOperator(expr.at(-1))) return expr.slice(0, -1) + key
    // 結尾是小數點時先去掉
    return expr.replace(/\.$/, '') + key
  }

  const operand = lastOperand(expr)
  const digits = currencyDigits(currency)

  if (key === '.') {
    if (digits === 0 || operand.includes('.')) return expr
    return expr + (operand === '' ? '0.' : '.')
  }

  // 數字鍵（含 00）
  const [whole, fraction] = operand.split('.')
  if (fraction !== undefined) {
    if (fraction.length + key.length > digits) return expr
    return expr + key
  }
  if (whole === '0' || whole === '') {
    if (key === '00') return whole === '' ? expr + '0' : expr
    // 把開頭的 0 換掉
    return expr.slice(0, expr.length - whole.length) + key
  }
  if (whole.length + key.length > MAX_INTEGER_DIGITS) return expr
  return expr + key
}

/** 算式是否含有運算（顯示「= 結果」用） */
export function hasOperation(expr: string): boolean {
  return /\d[+-]\d/.test(expr)
}

/**
 * 計算算式，回傳整數最小單位。空字串回傳 0；結尾的運算子或小數點會被忽略。
 * 結果可能為 0 或負數，由呼叫端判斷是否合法。
 */
export function evaluateExpression(
  expr: string,
  currency: CurrencyCode,
): MinorUnits {
  const cleaned = expr.replace(/[+-]$/, '').replace(/\.$/, '')
  if (cleaned === '') return 0
  const parts = cleaned.match(/[+-]?[^+-]+/g) ?? []
  let total = 0
  for (const part of parts) {
    const sign = part.startsWith('-') ? -1 : 1
    const value = parseAmountInput(part.replace(/^[+-]/, ''), currency)
    if (value === null) return Number.NaN
    total += sign * value
  }
  return total
}

/** 整數最小單位 → 鍵盤算式（編輯舊交易時使用）。1234 USD → '12.34' */
export function expressionFromMinor(
  minor: MinorUnits,
  currency: CurrencyCode,
): string {
  if (minor <= 0) return ''
  const digits = currencyDigits(currency)
  const text = fromMinorUnits(minor, currency).toFixed(digits)
  return digits > 0 ? text.replace(/\.?0+$/, '') : text
}
