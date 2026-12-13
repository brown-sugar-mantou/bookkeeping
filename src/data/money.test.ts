import { describe, expect, it } from 'vitest'
import {
  currencyDigits,
  fromMinorUnits,
  isValidAmount,
  parseAmountInput,
  toMinorUnits,
} from './money'

describe('money', () => {
  it('幣別小數位數', () => {
    expect(currencyDigits('TWD')).toBe(0)
    expect(currencyDigits('USD')).toBe(2)
    expect(currencyDigits('JPY')).toBe(0)
    expect(currencyDigits('???')).toBe(2)
  })

  it('一般金額與最小單位互轉，沒有浮點誤差', () => {
    expect(toMinorUnits(0.1 + 0.2, 'USD')).toBe(30)
    expect(toMinorUnits(12.345, 'USD')).toBe(1235)
    expect(toMinorUnits(120, 'TWD')).toBe(120)
    expect(toMinorUnits(-0.001, 'USD')).toBe(0)
    expect(fromMinorUnits(1234, 'USD')).toBe(12.34)
    expect(fromMinorUnits(1234, 'TWD')).toBe(1234)
  })

  it('解析輸入字串', () => {
    expect(parseAmountInput(' 1,234 ', 'TWD')).toBe(1234)
    expect(parseAmountInput('1.5', 'USD')).toBe(150)
    expect(parseAmountInput('1.', 'USD')).toBe(100)
    expect(parseAmountInput('-2.05', 'USD')).toBe(-205)
    expect(parseAmountInput('-0', 'TWD')).toBe(0)
    expect(parseAmountInput('1.5', 'TWD')).toBeNull()
    expect(parseAmountInput('1.234', 'USD')).toBeNull()
    expect(parseAmountInput('abc', 'TWD')).toBeNull()
    expect(parseAmountInput('', 'TWD')).toBeNull()
    expect(parseAmountInput('99999999999999999999', 'TWD')).toBeNull()
  })

  it('交易金額必須是正整數', () => {
    expect(isValidAmount(1)).toBe(true)
    expect(isValidAmount(0)).toBe(false)
    expect(isValidAmount(-5)).toBe(false)
    expect(isValidAmount(1.5)).toBe(false)
    expect(isValidAmount(Number.NaN)).toBe(false)
  })
})
