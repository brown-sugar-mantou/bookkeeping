/*
 * PIN 雜湊：PBKDF2-SHA256（Web Crypto）。PIN 只用來防旁人偷看，不是資料加密。
 * 存在 settings.pinHash 的格式：'pbkdf2-sha256$<迭代次數>$<PIN 位數>$<base64 雜湊>'，
 * 記下位數是為了在鎖定畫面輸入滿位數時自動驗證。
 */

export const PIN_MIN_LENGTH = 4
export const PIN_MAX_LENGTH = 6
const ITERATIONS = 100_000
const PREFIX = 'pbkdf2-sha256'

export function isValidPin(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_MIN_LENGTH},${PIN_MAX_LENGTH}}$`).test(pin)
}

function toBase64(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const s = atob(value)
  const bytes = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i)
  return bytes
}

async function derive(
  pin: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  )
  return toBase64(new Uint8Array(bits))
}

/** 產生新的 PIN 雜湊與鹽值，分別存到 settings.pinHash、settings.pinSalt */
export async function hashPin(
  pin: string,
  iterations = ITERATIONS,
): Promise<{ pinHash: string; pinSalt: string }> {
  if (!isValidPin(pin)) throw new Error('PIN 必須是 4–6 位數字')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(pin, salt, iterations)
  return {
    pinHash: `${PREFIX}$${iterations}$${pin.length}$${hash}`,
    pinSalt: toBase64(salt),
  }
}

/** 從雜湊字串取出 PIN 位數；格式不符回傳 null */
export function pinLengthOf(pinHash: string): number | null {
  const parts = pinHash.split('$')
  if (parts.length !== 4 || parts[0] !== PREFIX) return null
  const length = Number(parts[2])
  return Number.isInteger(length) ? length : null
}

export async function verifyPin(
  pin: string,
  pinHash: string,
  pinSalt: string,
): Promise<boolean> {
  const parts = pinHash.split('$')
  if (parts.length !== 4 || parts[0] !== PREFIX) return false
  const iterations = Number(parts[1])
  if (!Number.isInteger(iterations) || iterations <= 0) return false
  const hash = await derive(pin, fromBase64(pinSalt), iterations)
  // 長度固定，逐字比較即可；這裡不是伺服器端，時序攻擊不適用
  return hash === parts[3]
}
