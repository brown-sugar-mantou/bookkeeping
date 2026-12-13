import { beforeEach, describe, expect, it } from 'vitest'
import {
  getLockout,
  isPinFlagSet,
  LOCKOUT_MS,
  MAX_ATTEMPTS,
  recordFailure,
  resetLockout,
  setPinFlag,
} from './lock'

beforeEach(() => localStorage.clear())

describe('PIN 鎖定狀態', () => {
  it('旗標可開關', () => {
    expect(isPinFlagSet()).toBe(false)
    setPinFlag(true)
    expect(isPinFlagSet()).toBe(true)
    setPinFlag(false)
    expect(isPinFlagSet()).toBe(false)
  })

  it(`連續輸錯 ${MAX_ATTEMPTS} 次後暫停`, () => {
    const now = 1_000_000
    for (let i = 1; i < MAX_ATTEMPTS; i++) {
      expect(recordFailure(now)).toEqual({ failures: i, until: 0 })
    }
    expect(recordFailure(now)).toEqual({ failures: 0, until: now + LOCKOUT_MS })
    expect(getLockout().until).toBe(now + LOCKOUT_MS)
    resetLockout()
    expect(getLockout()).toEqual({ failures: 0, until: 0 })
  })
})
