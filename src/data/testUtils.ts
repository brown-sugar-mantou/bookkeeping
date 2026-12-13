import { beforeEach } from 'vitest'
import { listCategories } from './categories'
import { listAccounts } from './accounts'
import { db } from './db'
import { initDatabase } from './setup'

/** 每個測試前換一個全新的資料庫並建立預設資料 */
export function useFreshDatabase(): void {
  beforeEach(async () => {
    db.close()
    await db.delete()
    await initDatabase()
  })
}

export async function defaults() {
  const [cash] = await listAccounts()
  const categories = await listCategories()
  const byKey = (key: string) => {
    const c = categories.find((c) => c.builtinKey === key)
    if (!c) throw new Error(`no category ${key}`)
    return c
  }
  return {
    cash,
    food: byKey('food'),
    transport: byKey('transport'),
    salary: byKey('salary'),
  }
}
