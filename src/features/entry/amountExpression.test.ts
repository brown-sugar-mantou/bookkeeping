import { describe, expect, it } from 'vitest'
import {
  evaluateExpression,
  expressionFromMinor,
  hasOperation,
  pressKey,
  type KeypadKey,
} from './amountExpression'

function type(keys: KeypadKey[], currency = 'TWD', start = '') {
  return keys.reduce((expr, key) => pressKey(expr, key, currency), start)
}

describe('pressKey', () => {
  it('輸入數字、00 與退格', () => {
    expect(type(['1', '2', '00'])).toBe('1200')
    expect(type(['1', '2', 'backspace'])).toBe('1')
    expect(type(['5', 'clear'])).toBe('')
  })

  it('開頭的 0 會被取代，不能以 00 或運算子開頭', () => {
    expect(type(['0', '7'])).toBe('7')
    expect(type(['00'])).toBe('0')
    expect(type(['0', '00'])).toBe('0')
    expect(type(['+'])).toBe('')
    expect(type(['-'])).toBe('')
  })

  it('連按運算子會取代前一個', () => {
    expect(type(['1', '+', '-', '2'])).toBe('1-2')
  })

  it('TWD 不能輸入小數點', () => {
    expect(type(['1', '.', '5'])).toBe('15')
  })

  it('USD 最多兩位小數，小數點只能一個', () => {
    expect(type(['1', '.', '2', '3', '4'], 'USD')).toBe('1.23')
    expect(type(['.', '5', '.'], 'USD')).toBe('0.5')
    expect(type(['1', '.', '+', '2'], 'USD')).toBe('1+2')
  })

  it('每個數字最多 9 位整數', () => {
    expect(type(Array(12).fill('9') as KeypadKey[])).toBe('999999999')
  })
})

describe('evaluateExpression', () => {
  it('計算加減，忽略結尾的運算子', () => {
    expect(evaluateExpression('120+35-5', 'TWD')).toBe(150)
    expect(evaluateExpression('120+', 'TWD')).toBe(120)
    expect(evaluateExpression('', 'TWD')).toBe(0)
    expect(evaluateExpression('10-30', 'TWD')).toBe(-20)
  })

  it('換成整數最小單位', () => {
    expect(evaluateExpression('1.5+0.25', 'USD')).toBe(175)
    expect(evaluateExpression('2.', 'USD')).toBe(200)
  })
})

describe('其他工具', () => {
  it('hasOperation', () => {
    expect(hasOperation('12+3')).toBe(true)
    expect(hasOperation('12+')).toBe(false)
    expect(hasOperation('12')).toBe(false)
  })

  it('expressionFromMinor', () => {
    expect(expressionFromMinor(1500, 'TWD')).toBe('1500')
    expect(expressionFromMinor(1250, 'USD')).toBe('12.5')
    expect(expressionFromMinor(1200, 'USD')).toBe('12')
    expect(expressionFromMinor(0, 'TWD')).toBe('')
  })
})
