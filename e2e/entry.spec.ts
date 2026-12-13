import { expect, test, type Page } from '@playwright/test'

/*
 * 記一筆／編輯交易（T3）：使用正式打包後的網站與真正的 IndexedDB。
 */

type StoredTransaction = {
  id: string
  type: string
  amount: number
  accountId: string
  toAccountId: string | null
  categoryId: string | null
  note: string
  date: string
}

/** 直接讀 IndexedDB 裡的資料（不經過 app 程式碼） */
async function readStore<T>(page: Page, store: string): Promise<T[]> {
  return page.evaluate(
    (name) =>
      new Promise<T[]>((resolve, reject) => {
        const open = indexedDB.open('bookkeeping')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const req = open.result
            .transaction(name, 'readonly')
            .objectStore(name)
            .getAll()
          req.onsuccess = () => {
            open.result.close()
            resolve(req.result as T[])
          }
          req.onerror = () => reject(req.error)
        }
      }),
    store,
  )
}

const transactions = (page: Page) =>
  readStore<StoredTransaction>(page, 'transactions')

test.beforeEach(async ({ page }) => {
  // 模擬從主畫面開啟，略過安裝教學
  await page.addInitScript(() => {
    Object.defineProperty(window.navigator, 'standalone', { value: true })
  })
  await page.goto('./')
  await expect(page.getByRole('heading', { name: '首頁' })).toBeVisible()
})

function keypad(page: Page) {
  return page.getByRole('group', { name: '金額鍵盤' })
}

async function press(page: Page, ...keys: string[]) {
  for (const key of keys) {
    await keypad(page).getByRole('button', { name: key, exact: true }).click()
  }
}

test('新增支出：記一筆 → 金額 → 儲存，三次點擊', async ({ page }) => {
  await page.getByRole('link', { name: '記一筆' }).click()
  const sheet = page.getByRole('dialog', { name: '記一筆' })
  await expect(sheet).toBeVisible()
  // 預設已選好支出、分類與帳戶
  await expect(sheet.getByRole('radio', { name: '支出' })).toBeChecked()
  await expect(
    sheet.getByRole('button', { name: '餐飲', pressed: true }),
  ).toBeVisible()

  await press(page, '5')
  await press(page, '儲存')
  await expect(sheet).toBeHidden()
  expect(new URL(page.url()).hash).toBe('#/')

  const [tx] = await transactions(page)
  expect(tx).toMatchObject({ type: 'expense', amount: 5, note: '' })
  expect(tx.categoryId).toBeTruthy()
})

test('新增收入：用加減算金額、選分類、填備註', async ({ page }) => {
  await page.getByRole('link', { name: '記一筆' }).click()
  const sheet = page.getByRole('dialog', { name: '記一筆' })
  await sheet.getByText('收入', { exact: true }).click()
  await sheet.getByRole('button', { name: '獎金' }).click()
  await sheet.getByLabel('備註').fill('年終')
  await press(page, '3', '0', '0', '0', '0', '加', '5', '0', '0', '0')
  await expect(sheet.getByRole('status', { name: '金額' })).toHaveText(/35,000/)
  await press(page, '儲存')
  await expect(sheet).toBeHidden()

  const [tx] = await transactions(page)
  expect(tx).toMatchObject({ type: 'income', amount: 35000, note: '年終' })
})

test('新增轉帳：金額需大於 0，不能轉到同一個帳戶', async ({ page }) => {
  // 先建立第二個帳戶（帳戶管理是 T6，這裡直接寫入資料庫）
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('bookkeeping')
        open.onsuccess = () => {
          const now = Date.now()
          const tx = open.result.transaction('accounts', 'readwrite')
          tx.objectStore('accounts').put({
            id: 'e2e-bank',
            name: '銀行',
            type: 'bank',
            currency: 'TWD',
            initialBalance: 0,
            icon: '🏦',
            color: null,
            order: 99,
            archived: false,
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
          })
          tx.oncomplete = () => {
            open.result.close()
            resolve()
          }
          tx.onerror = () => reject(tx.error)
        }
      }),
  )
  await page.reload()

  await page.getByRole('link', { name: '記一筆' }).click()
  const sheet = page.getByRole('dialog', { name: '記一筆' })
  await sheet.getByText('轉帳', { exact: true }).click()
  await expect(sheet.getByRole('group', { name: '分類' })).toHaveCount(0)

  await press(page, '儲存')
  await expect(sheet.getByRole('alert')).toHaveText('請輸入金額')

  const from = sheet.getByLabel('轉出')
  const to = sheet.getByLabel('轉入')
  await from.selectOption({ label: '🏦 銀行' })
  // 選到相同帳戶時自動對調
  await expect(to).not.toHaveValue('e2e-bank')
  await to.selectOption({ label: '🏦 銀行' })
  await expect(from).not.toHaveValue('e2e-bank')

  await press(page, '1', '0', '0', '0', '儲存')
  await expect(sheet).toBeHidden()
  const [tx] = await transactions(page)
  expect(tx).toMatchObject({
    type: 'transfer',
    amount: 1000,
    toAccountId: 'e2e-bank',
    categoryId: null,
  })
  expect(tx.accountId).not.toBe('e2e-bank')
})

test('編輯交易：?entry=<id> 開啟、修改後儲存', async ({ page }) => {
  await page.getByRole('link', { name: '記一筆' }).click()
  await press(page, '8', '0', '儲存')
  await expect(page.getByRole('dialog')).toBeHidden()
  const [created] = await transactions(page)

  await page.goto(`./#/transactions?entry=${created.id}`)
  const sheet = page.getByRole('dialog', { name: '編輯交易' })
  await expect(sheet.getByRole('status', { name: '金額' })).toHaveText(/80/)
  await sheet.getByRole('button', { name: '飲料' }).click()
  await sheet.getByLabel('備註').fill('改成飲料')
  await press(page, '刪除一位', '5', '儲存')
  await expect(sheet).toBeHidden()
  expect(new URL(page.url()).hash).toBe('#/transactions')

  const all = await transactions(page)
  expect(all).toHaveLength(1)
  expect(all[0]).toMatchObject({
    id: created.id,
    amount: 85,
    note: '改成飲料',
  })
  expect(all[0].categoryId).not.toBe(created.categoryId)
})
