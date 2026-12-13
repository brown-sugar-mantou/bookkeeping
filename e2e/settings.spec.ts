import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  // 模擬從主畫面開啟（iOS 的 navigator.standalone）
  await page.addInitScript(() => {
    Object.defineProperty(window.navigator, 'standalone', { value: true })
  })
})

async function typePin(page: Page, pin: string) {
  for (const d of pin) {
    await page.getByRole('button', { name: d, exact: true }).click()
  }
}

test('設定 PIN 後重新開啟 app 需要解鎖', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByRole('link', { name: 'PIN 碼鎖定' }).click()
  await page.getByRole('button', { name: '開啟 PIN 碼' }).click()
  await typePin(page, '1357')
  await page.getByRole('button', { name: '確定' }).click()
  await typePin(page, '1357')
  await expect(page.getByRole('status')).toHaveText('已設定 PIN 碼')

  await page.reload()
  await expect(page.getByText('輸入 PIN 碼')).toBeVisible()
  await typePin(page, '0000')
  await expect(page.getByRole('alert')).toContainText('PIN 不正確')
  await typePin(page, '1357')
  await expect(page.getByText('輸入 PIN 碼')).toBeHidden()
  await expect(page.getByRole('heading', { name: 'PIN 碼鎖定' })).toBeVisible()
})

test('備份頁可下載 JSON 備份並記錄上次備份時間', async ({ page }) => {
  await page.goto('./#/settings/backup')
  await expect(page.getByText('從未備份')).toBeVisible()
  // 測試瀏覽器不支援分享檔案時會改為下載
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => false })
  })
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: '立即備份' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^bookkeeping-backup-.*\.json$/)
  await expect(page.getByText('今天')).toBeVisible()
})
