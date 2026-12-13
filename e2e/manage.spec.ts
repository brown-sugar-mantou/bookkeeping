import { expect, test } from '@playwright/test'

/*
 * T6 帳戶與分類管理：在正式打包的網站上用真實資料層（IndexedDB）操作。
 */

test.beforeEach(async ({ page }) => {
  // 模擬從主畫面開啟，跳過安裝教學
  await page.addInitScript(() => {
    Object.defineProperty(window.navigator, 'standalone', { value: true })
  })
})

test('帳戶：新增、排序、封存與取消封存', async ({ page }) => {
  await page.goto('./#/settings/accounts')
  await expect(page.getByRole('heading', { name: '帳戶' })).toBeVisible()
  const list = page.getByRole('list', { name: '帳戶' })
  // 首次開啟會自動建立「現金」
  await expect(list.getByRole('listitem')).toHaveCount(1)
  await expect(list).toContainText('現金')

  await page.getByRole('button', { name: '新增帳戶' }).click()
  const dialog = page.getByRole('dialog', { name: '新增帳戶' })
  await dialog.getByLabel('名稱').fill('郵局')
  await dialog.getByLabel(/初始餘額/).fill('12,000')
  await dialog.getByRole('button', { name: '儲存' }).click()
  await expect(dialog).toBeHidden()
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await expect(list.getByRole('listitem').nth(1)).toContainText('$12,000')
  await expect(
    page.getByRole('listitem').filter({ hasText: '淨資產' }),
  ).toContainText('$12,000')

  // 用鍵盤把「郵局」移到最前面；離開再回來（重新從資料庫讀取）順序仍在
  await page.getByRole('button', { name: '調整「郵局」的順序' }).focus()
  await page.keyboard.press('ArrowUp')
  await expect(list.getByRole('listitem').first()).toContainText('郵局')
  await page.getByRole('link', { name: '設定' }).first().click()
  await expect(page).toHaveURL(/#\/settings$/)
  await page.goBack()
  await expect(list.getByRole('listitem').first()).toContainText('郵局')

  // 封存「現金」
  await list.getByRole('button', { name: /^現金/ }).click()
  await page.getByRole('button', { name: '封存帳戶' }).click()
  await expect(list.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByText('已封存（1）')).toBeVisible()

  // 只剩一個帳戶時不能封存
  await list.getByRole('button', { name: /^郵局/ }).click()
  await expect(page.getByRole('button', { name: '封存帳戶' })).toBeDisabled()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: '取消', exact: true })
    .click()

  await page.getByRole('button', { name: '取消封存「現金」' }).click()
  await expect(list.getByRole('listitem')).toHaveCount(2)
})

test('分類：新增收入分類、封存支出分類', async ({ page }) => {
  await page.goto('./#/settings/categories')
  const expense = page.getByRole('list', { name: '支出分類' })
  await expect(expense.getByRole('listitem')).toHaveCount(15)
  await expect(expense.getByRole('listitem').first()).toContainText('餐飲')

  await expense.getByRole('button', { name: /^飲料/ }).click()
  await page.getByRole('button', { name: '封存分類' }).click()
  await expect(expense.getByRole('listitem')).toHaveCount(14)
  await expect(page.getByText('已封存（1）')).toBeVisible()

  await page.getByRole('radio', { name: '收入' }).check({ force: true })
  const income = page.getByRole('list', { name: '收入分類' })
  await expect(income.getByRole('listitem')).toHaveCount(5)
  await page.getByRole('button', { name: '新增收入分類' }).click()
  const dialog = page.getByRole('dialog', { name: '新增收入分類' })
  await dialog.getByLabel('名稱').fill('利息')
  await dialog.getByRole('radio', { name: '📈' }).click()
  await dialog.getByRole('button', { name: '儲存' }).click()
  await expect(income.getByRole('listitem')).toHaveCount(6)
  await expect(income.getByRole('listitem').last()).toContainText('利息')
})

test('返回鍵回到設定頁', async ({ page }) => {
  await page.goto('./#/settings/categories')
  await page.getByRole('link', { name: '設定' }).first().click()
  await expect(page).toHaveURL(/#\/settings$/)
})
