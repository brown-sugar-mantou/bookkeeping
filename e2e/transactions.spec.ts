import { expect, test, type Page } from '@playwright/test'

/*
 * 交易列表（T4）。記帳表單（T3）完成前，直接寫入 IndexedDB 準備資料，
 * 寫入的欄位與 src/data/types.ts 的 Transaction 相同。
 */

interface Seed {
  date: string
  amount: number
  note: string
  type: 'expense' | 'income'
}

/** 等 app 建好資料庫（現金帳戶與內建分類）後寫入交易，再重新載入 */
async function seed(page: Page, rows: Seed[]) {
  await page.waitForFunction(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('bookkeeping')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    if (!db.objectStoreNames.contains('accounts')) {
      db.close()
      return false
    }
    const count = await new Promise<number>((resolve) => {
      const req = db.transaction('accounts').objectStore('accounts').count()
      req.onsuccess = () => resolve(req.result)
    })
    db.close()
    return count > 0
  })
  await page.evaluate(async (rows) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('bookkeeping')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const getAll = <T>(store: string) =>
      new Promise<T[]>((resolve) => {
        const req = db.transaction(store).objectStore(store).getAll()
        req.onsuccess = () => resolve(req.result as T[])
      })
    const accounts = await getAll<{ id: string }>('accounts')
    const categories = await getAll<{ id: string; kind: string }>('categories')
    const expenseCat = categories.find((c) => c.kind === 'expense')!
    const incomeCat = categories.find((c) => c.kind === 'income')!
    const tx = db.transaction('transactions', 'readwrite')
    const store = tx.objectStore('transactions')
    rows.forEach((r, i) => {
      store.put({
        id: `e2e-${i}`,
        type: r.type,
        date: r.date,
        amount: r.amount,
        currency: 'TWD',
        note: r.note,
        accountId: accounts[0].id,
        categoryId: r.type === 'expense' ? expenseCat.id : incomeCat.id,
        toAccountId: null,
        createdAt: i,
        updatedAt: i,
        deletedAt: null,
      })
    })
    await new Promise((resolve) => (tx.oncomplete = resolve))
    db.close()
  }, rows)
  await page.reload()
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function thisMonthDay(day: number) {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(day)}`
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window.navigator, 'standalone', { value: true })
  })
})

test('空月份顯示提示；有資料時依日分組，可搜尋、刪除與復原', async ({
  page,
}) => {
  await page.goto('./#/transactions')
  await expect(page.getByRole('heading', { name: '明細' })).toBeVisible()
  await expect(page.getByText(/還沒有記帳/)).toBeVisible()

  await seed(page, [
    { date: thisMonthDay(2), amount: 150, note: '午餐便當', type: 'expense' },
    { date: thisMonthDay(2), amount: 60, note: '咖啡', type: 'expense' },
    { date: thisMonthDay(1), amount: 30000, note: '薪水', type: 'income' },
  ])
  const list = page.getByRole('list', { name: '交易列表' })
  await expect(list).toBeVisible()
  await expect(page.getByText('3 筆')).toBeVisible()
  await expect(list.getByText('午餐便當', { exact: false })).toBeVisible()

  // 搜尋
  await page.getByRole('searchbox', { name: '搜尋備註' }).fill('咖啡')
  await expect(page.getByText('1 筆')).toBeVisible()
  await page.getByRole('searchbox', { name: '搜尋備註' }).fill('不存在')
  await expect(page.getByText('找不到符合的交易')).toBeVisible()
  await page.getByRole('button', { name: '清除搜尋與篩選' }).click()
  await expect(page.getByText('3 筆')).toBeVisible()

  // 左滑露出刪除
  const row = page.getByRole('button', { name: /^午餐便當 支出/ })
  const box = (await row.boundingBox())!
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + box.width - 20, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 80, y, { steps: 4 })
  await page.mouse.move(box.x + box.width - 140, y, { steps: 4 })
  await page.mouse.up()
  await page.getByRole('button', { name: /^刪除 午餐便當/ }).click()
  await expect(page.getByRole('status')).toContainText('已刪除 午餐便當')
  await expect(page.getByText('2 筆')).toBeVisible()

  await page.getByRole('button', { name: '復原' }).click()
  await expect(page.getByText('3 筆')).toBeVisible()
})

test('篩選只看收入', async ({ page }) => {
  await page.goto('./#/transactions')
  await seed(page, [
    { date: thisMonthDay(3), amount: 150, note: '午餐', type: 'expense' },
    { date: thisMonthDay(1), amount: 30000, note: '薪水', type: 'income' },
  ])
  await expect(page.getByText('2 筆')).toBeVisible()
  await page.getByRole('button', { name: '篩選' }).click()
  const sheet = page.getByRole('dialog', { name: '篩選' })
  await sheet.getByRole('button', { name: '收入', exact: true }).click()
  await sheet.getByRole('button', { name: '套用' }).click()
  await expect(page.getByText('1 筆')).toBeVisible()
  await expect(
    page.getByRole('button', { name: '篩選（已選 1 項）' }),
  ).toBeVisible()
})

test('10,000 筆資料只畫出可視範圍的列', async ({ page }) => {
  await page.goto('./#/transactions')
  const rows: Seed[] = []
  for (let i = 0; i < 10_000; i++) {
    rows.push({
      date: thisMonthDay((i % 28) + 1),
      amount: 10 + (i % 500),
      note: `第 ${i} 筆`,
      type: 'expense',
    })
  }
  await seed(page, rows)
  await expect(page.getByText('10000 筆')).toBeVisible({ timeout: 15_000 })
  const items = page.getByRole('listitem')
  expect(await items.count()).toBeLessThan(60)
  // 捲到底仍只有少量 DOM
  await page
    .getByRole('list', { name: '交易列表' })
    .evaluate((el) => el.parentElement!.scrollTo(0, el.scrollHeight))
  await expect(page.getByText(/^第 0 筆 ·/)).toBeVisible()
  expect(await items.count()).toBeLessThan(60)
})
