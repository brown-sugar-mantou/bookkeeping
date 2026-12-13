import { describe, expect, it } from 'vitest'
import { BUILTIN_CATEGORIES } from './builtinCategories'
import {
  archiveCategory,
  createCategory,
  getCategory,
  listCategories,
  reorderCategories,
  unarchiveCategory,
  updateCategory,
} from './categories'
import { isDataError } from './errors'
import { useFreshDatabase } from './testUtils'

describe('categories', () => {
  useFreshDatabase()

  it('建立內建分類：15 個支出、5 個收入，支出在前', async () => {
    const all = await listCategories()
    expect(all).toHaveLength(BUILTIN_CATEGORIES.length)
    expect(all.filter((c) => c.kind === 'expense')).toHaveLength(15)
    expect(all.filter((c) => c.kind === 'income')).toHaveLength(5)
    expect(all[0]).toMatchObject({ builtinKey: 'food', order: 0 })
    expect(all.at(-1)?.kind).toBe('income')
  })

  it('新增排在同類最後、編輯、排序', async () => {
    const pet = await createCategory({
      name: '寵物',
      kind: 'expense',
      icon: '🐶',
      color: 'brown',
    })
    expect(pet.order).toBe(15)
    expect(pet.builtinKey).toBeNull()
    await updateCategory(pet.id, { name: '毛孩', color: 'amber' })
    expect(await getCategory(pet.id)).toMatchObject({
      name: '毛孩',
      color: 'amber',
    })

    const income = await listCategories({ kind: 'income' })
    const reversed = income.map((c) => c.id).reverse()
    await reorderCategories('income', reversed)
    expect((await listCategories({ kind: 'income' })).map((c) => c.id)).toEqual(
      reversed,
    )
    await expect(
      reorderCategories('expense', [income[0].id]),
    ).rejects.toSatisfy((e) => isDataError(e, 'CATEGORY_KIND_MISMATCH'))
  })

  it('封存後不在選單，但仍可用 id 取得', async () => {
    const [first] = await listCategories({ kind: 'expense' })
    await archiveCategory(first.id)
    expect((await listCategories()).some((c) => c.id === first.id)).toBe(false)
    expect(
      (await listCategories({ includeArchived: true })).some(
        (c) => c.id === first.id,
      ),
    ).toBe(true)
    expect((await getCategory(first.id))?.archived).toBe(true)
    await unarchiveCategory(first.id)
    expect((await listCategories())[0].id).toBe(first.id)
  })
})
