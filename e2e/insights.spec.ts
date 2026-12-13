import { expect, test } from '@playwright/test'

test.describe('首頁、報表與預算（全新資料庫）', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window.navigator, 'standalone', { value: true })
    })
  })

  test('首頁顯示本月摘要、記一筆與空狀態，設定預算後出現進度條', async ({
    page,
  }) => {
    await page.goto('./')
    await expect(page.getByRole('region', { name: '本月摘要' })).toBeVisible()
    await expect(page.getByText('還沒有任何記錄')).toBeVisible()
    await expect(page.getByText('你還沒有備份過資料')).toBeVisible()

    await page.getByRole('link', { name: '設定每月預算' }).click()
    await expect(page.getByRole('heading', { name: '每月預算' })).toBeVisible()
    await page.getByLabel('每月預算').fill('20000')
    await page.getByRole('button', { name: '儲存' }).click()
    await expect(page.getByText('已儲存')).toBeVisible()

    await page.goto('./#/')
    await expect(page.getByText('還剩 $20,000')).toBeVisible()
    await expect(page.getByRole('progressbar')).toBeVisible()
  })

  test('報表沒有資料時顯示空狀態，可切換月份', async ({ page }) => {
    await page.goto('./#/reports')
    await expect(page.getByText('這個月沒有收支記錄')).toBeVisible()
    await expect(page.getByRole('button', { name: '下個月' })).toBeDisabled()
    await page.getByRole('button', { name: '上個月' }).click()
    expect(new URL(page.url()).hash).toMatch(/^#\/reports\?month=\d{4}-\d{2}$/)
    await expect(page.getByText('這個月沒有收支記錄')).toBeVisible()
  })
})
