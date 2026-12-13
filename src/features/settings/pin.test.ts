import { describe, expect, it } from 'vitest'
import { hashPin, isValidPin, pinLengthOf, verifyPin } from './pin'

describe('PIN 雜湊', () => {
  it('只接受 4–6 位數字', () => {
    expect(isValidPin('1234')).toBe(true)
    expect(isValidPin('123456')).toBe(true)
    expect(isValidPin('123')).toBe(false)
    expect(isValidPin('1234567')).toBe(false)
    expect(isValidPin('12a4')).toBe(false)
  })

  it('正確的 PIN 驗證成功，錯的失敗，且不存明碼', async () => {
    const { pinHash, pinSalt } = await hashPin('482915', 1000)
    expect(pinHash).not.toContain('482915')
    expect(pinLengthOf(pinHash)).toBe(6)
    expect(await verifyPin('482915', pinHash, pinSalt)).toBe(true)
    expect(await verifyPin('482916', pinHash, pinSalt)).toBe(false)
  })

  it('每次產生不同的鹽值', async () => {
    const a = await hashPin('1234', 1000)
    const b = await hashPin('1234', 1000)
    expect(a.pinSalt).not.toBe(b.pinSalt)
    expect(a.pinHash).not.toBe(b.pinHash)
  })

  it('格式不符的雜湊一律驗證失敗', async () => {
    expect(await verifyPin('1234', 'abc', 'AAAA')).toBe(false)
    expect(pinLengthOf('abc')).toBeNull()
  })

  it('拒絕不合法的 PIN', async () => {
    await expect(hashPin('12')).rejects.toThrow()
  })
})
