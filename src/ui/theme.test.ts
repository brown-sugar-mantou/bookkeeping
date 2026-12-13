/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CATEGORY_COLORS, categoryColor } from './colors'

// 在 Vitest 裡 CSS 匯入會被清空，所以直接讀檔
const css = readFileSync(resolve(process.cwd(), 'src/ui/theme.css'), 'utf8')

function block(after: string): Map<string, string> {
  const start = css.indexOf('{', css.indexOf(after)) + 1
  const end = css.indexOf('}', start)
  const vars = new Map<string, string>()
  for (const m of css.slice(start, end).matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    vars.set(m[1], m[2].trim())
  }
  return vars
}

const light = block(":root,\n[data-theme='light']")
const systemDark = block(":root:not([data-theme='light'])")
const forcedDark = block("\n[data-theme='dark'] {")

describe('theme.css', () => {
  it('「跟隨系統」與「強制深色」兩段深色數值一致', () => {
    expect(systemDark.size).toBeGreaterThan(20)
    expect(Object.fromEntries(systemDark)).toEqual(
      Object.fromEntries(forcedDark),
    )
  })

  it('淺色與深色定義了同一組變數', () => {
    expect([...light.keys()].sort()).toEqual([...forcedDark.keys()].sort())
  })

  it('每個分類色名在淺色與深色都有色碼', () => {
    for (const { key } of CATEGORY_COLORS) {
      expect(light.get(`--cat-${key}`)).toMatch(/^#[0-9a-f]{6}$/)
      expect(forcedDark.get(`--cat-${key}`)).toMatch(/^#[0-9a-f]{6}$/)
    }
  })
})

describe('categoryColor', () => {
  it('色名轉成會跟主題切換的 CSS 變數', () => {
    expect(categoryColor('orange')).toBe('var(--cat-orange)')
  })
  it('未知或空的色名退回灰色', () => {
    expect(categoryColor('rainbow')).toBe('var(--cat-gray)')
    expect(categoryColor(undefined)).toBe('var(--cat-gray)')
  })
})
