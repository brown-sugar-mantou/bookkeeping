import { describe, expect, it } from 'vitest'
import { formatAmount } from './format'

describe('formatAmount', () => {
  it('TWD 沒有小數、有千分位', () => {
    expect(formatAmount(0, 'TWD')).toBe('$0')
    expect(formatAmount(150, 'TWD')).toBe('$150')
    expect(formatAmount(1234567, 'TWD')).toBe('$1,234,567')
  })

  it('預設幣別是 TWD', () => {
    expect(formatAmount(1000)).toBe('$1,000')
  })

  it('USD 固定 2 位小數', () => {
    expect(formatAmount(123456, 'USD')).toBe('US$1,234.56')
    expect(formatAmount(5, 'USD')).toBe('US$0.05')
    expect(formatAmount(100, 'USD')).toBe('US$1.00')
  })

  it('負數顯示負號', () => {
    expect(formatAmount(-1234, 'TWD')).toBe('-$1,234')
    expect(formatAmount(-123456, 'USD')).toBe('-US$1,234.56')
  })

  it('sign 選項：正數加號、不顯示正負號、零不帶符號', () => {
    expect(formatAmount(500, 'TWD', { sign: 'exceptZero' })).toBe('+$500')
    expect(formatAmount(-500, 'TWD', { sign: 'exceptZero' })).toBe('-$500')
    expect(formatAmount(0, 'TWD', { sign: 'exceptZero' })).toBe('$0')
    expect(formatAmount(-500, 'TWD', { sign: 'never' })).toBe('$500')
  })

  it('負零不會顯示成 -$0', () => {
    expect(formatAmount(-0, 'TWD')).toBe('$0')
  })

  it('可以不顯示幣別符號', () => {
    expect(formatAmount(1234567, 'TWD', { symbol: false })).toBe('1,234,567')
    expect(formatAmount(-123456, 'USD', { symbol: false })).toBe('-1,234.56')
  })

  it('非整數金額會丟錯，避免浮點數混進資料', () => {
    expect(() => formatAmount(1.5, 'TWD')).toThrow(RangeError)
    expect(() => formatAmount(Number.NaN, 'TWD')).toThrow(RangeError)
  })
})
