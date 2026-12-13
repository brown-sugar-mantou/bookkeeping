import { expect, test } from '@playwright/test'

// 與 playwright.config.ts 的 DEV_PORT 相同
const SHOWCASE = 'http://localhost:5174/bookkeeping/#/ui'

test.describe('設計系統展示頁（開發模式）', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(SHOWCASE)
    await expect(page.getByRole('heading', { name: '元件展示' })).toBeVisible()
  })

  test('所有可點擊元素至少 44×44 pt', async ({ page }) => {
    const targets = page.locator(
      'button, a[href], [role="radiogroup"] label, input:not(.sr-only), select, textarea',
    )
    const count = await targets.count()
    expect(count).toBeGreaterThan(20)
    const tooSmall: string[] = []
    for (let i = 0; i < count; i++) {
      const el = targets.nth(i)
      const box = await el.boundingBox()
      if (!box) continue
      if (box.width < 44 || box.height < 44) {
        const name =
          (await el.getAttribute('aria-label')) ?? (await el.innerText())
        tooSmall.push(
          `${name.trim()}（${Math.round(box.width)}×${Math.round(box.height)}）`,
        )
      }
    }
    expect(tooSmall).toEqual([])
  })

  test('淺色與深色區塊使用不同的背景色', async ({ page }) => {
    const bg = (theme: string) =>
      page
        .locator(`[data-theme="${theme}"]`)
        .first()
        .evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(await bg('light')).toBe('rgb(242, 242, 247)')
    expect(await bg('dark')).toBe('rgb(0, 0, 0)')
  })

  test('深色模式跟隨系統', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    const bodyBg = () =>
      page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    expect(await bodyBg()).toBe('rgb(0, 0, 0)')
    await page.emulateMedia({ colorScheme: 'light' })
    expect(await bodyBg()).toBe('rgb(242, 242, 247)')
  })

  test('底部面板可開啟並以 Esc 關閉', async ({ page }) => {
    // 關掉滑入動畫，才能量到最終位置（也順便驗證「減少動態效果」設定有效）
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: '打開底部面板' }).click()
    const sheet = page.getByRole('dialog', { name: '記一筆' })
    await expect(sheet).toBeVisible()
    const box = await sheet.boundingBox()
    const viewport = page.viewportSize()!
    // 面板貼齊畫面底部
    expect(Math.round(box!.y + box!.height)).toBe(viewport.height)
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
  })
})
