import { expect, test } from '@playwright/test'

test('iPhone Safari 分頁開啟時先顯示安裝教學', async ({ page }) => {
  await page.goto('./')
  await expect(
    page.getByRole('heading', { name: '把「記帳」加入主畫面' }),
  ).toBeVisible()
  await page.getByRole('button', { name: '先在瀏覽器裡看看' }).click()
  await expect(page.getByRole('heading', { name: '首頁' })).toBeVisible()
})

test.describe('主畫面 app 模式', () => {
  test.beforeEach(async ({ page }) => {
    // 模擬從主畫面開啟（iOS 的 navigator.standalone）
    await page.addInitScript(() => {
      Object.defineProperty(window.navigator, 'standalone', { value: true })
    })
  })

  test('底部 4 個分頁可切換，網址使用 hash 路由', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByRole('heading', { name: '首頁' })).toBeVisible()
    const nav = page.getByRole('navigation', { name: '主要分頁' })
    for (const [label, hash] of [
      ['明細', '#/transactions'],
      ['報表', '#/reports'],
      ['設定', '#/settings'],
      ['首頁', '#/'],
    ] as const) {
      await nav.getByRole('link', { name: label }).click()
      await expect(page.getByRole('heading', { name: label })).toBeVisible()
      expect(new URL(page.url()).hash).toBe(hash)
    }
  })

  test('直接開啟 hash 網址不會 404', async ({ page }) => {
    const res = await page.goto('./#/reports')
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('heading', { name: '報表' })).toBeVisible()
  })
})

test('manifest 與 iOS 圖示設定正確', async ({ page, request }) => {
  await page.goto('./')
  const manifestHref = await page
    .locator('link[rel="manifest"]')
    .getAttribute('href')
  expect(manifestHref).toBeTruthy()
  const manifest = await (await request.get(manifestHref!)).json()
  expect(manifest).toMatchObject({
    name: '記帳',
    display: 'standalone',
    start_url: '/bookkeeping/',
    scope: '/bookkeeping/',
  })
  const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes)
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']))
  expect(
    manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable'),
  ).toBe(true)

  const touchIcon = await page
    .locator('link[rel="apple-touch-icon"]')
    .getAttribute('href')
  expect(touchIcon).toBe('/bookkeeping/apple-touch-icon.png')
  expect((await request.get(touchIcon!)).ok()).toBe(true)
  await expect(
    page.locator('meta[name="apple-mobile-web-app-capable"]'),
  ).toHaveAttribute('content', 'yes')
})

test('Service Worker 啟用後可離線開啟', async ({ page, context }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window.navigator, 'standalone', { value: true })
  })
  await page.goto('./')
  await expect(page.getByRole('heading', { name: '首頁' })).toBeVisible()
  // 等 Service Worker 安裝完成並預先快取所有檔案
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    if (reg.active?.state !== 'activated') {
      await new Promise<void>((resolve) =>
        reg.active?.addEventListener('statechange', () => {
          if (reg.active?.state === 'activated') resolve()
        }),
      )
    }
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: '首頁' })).toBeVisible()
  await page.getByRole('link', { name: '報表' }).click()
  await expect(page.getByRole('heading', { name: '報表' })).toBeVisible()
})
