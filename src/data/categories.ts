import { db, isLive, newId, now } from './db'
import { DataError } from './errors'
import type {
  Category,
  CategoryKind,
  CategoryPatch,
  Id,
  NewCategoryInput,
} from './types'

export interface ListCategoriesOptions {
  /** 只取支出或收入；預設兩者 */
  kind?: CategoryKind
  /** 預設 false */
  includeArchived?: boolean
}

const KIND_ORDER: Record<CategoryKind, number> = { expense: 0, income: 1 }

/** 依 kind（支出在前）再依 order 排序；不含軟刪除 */
export async function listCategories(
  options: ListCategoriesOptions = {},
): Promise<Category[]> {
  const rows = options.kind
    ? await db.categories.where('kind').equals(options.kind).toArray()
    : await db.categories.toArray()
  return rows
    .filter((c) => isLive(c) && (options.includeArchived || !c.archived))
    .sort(
      (a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.order - b.order,
    )
}

/** 含已封存的分類，供舊交易顯示名稱與圖示 */
export async function getCategory(id: Id): Promise<Category | undefined> {
  const row = await db.categories.get(id)
  return row && isLive(row) ? row : undefined
}

async function requireCategory(id: Id): Promise<Category> {
  const row = await getCategory(id)
  if (!row) throw new DataError('NOT_FOUND', `找不到分類 ${id}`)
  return row
}

function cleanName(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) throw new DataError('INVALID_NAME', '名稱不可空白')
  return trimmed
}

/** 新分類排在同 kind 最後 */
export async function createCategory(
  input: NewCategoryInput,
): Promise<Category> {
  const name = cleanName(input.name)
  return db.transaction('rw', db.categories, async () => {
    const siblings = await db.categories
      .where('kind')
      .equals(input.kind)
      .toArray()
    const t = now()
    const category: Category = {
      id: newId(),
      createdAt: t,
      updatedAt: t,
      deletedAt: null,
      name,
      kind: input.kind,
      icon: input.icon,
      color: input.color,
      order: siblings.reduce((max, c) => Math.max(max, c.order + 1), 0),
      archived: false,
      builtinKey: null,
    }
    await db.categories.add(category)
    return category
  })
}

export async function updateCategory(
  id: Id,
  patch: CategoryPatch,
): Promise<Category> {
  return db.transaction('rw', db.categories, async () => {
    const current = await requireCategory(id)
    const next: Category = { ...current, updatedAt: now() }
    if (patch.name !== undefined) next.name = cleanName(patch.name)
    if (patch.icon !== undefined) next.icon = patch.icon
    if (patch.color !== undefined) next.color = patch.color
    await db.categories.put(next)
    return next
  })
}

async function setArchived(id: Id, archived: boolean): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    const current = await requireCategory(id)
    if (current.archived === archived) return
    await db.categories.put({ ...current, archived, updatedAt: now() })
  })
}

/** 封存：不再出現在記帳選單，舊交易照常顯示 */
export async function archiveCategory(id: Id): Promise<void> {
  await setArchived(id, true)
}

export async function unarchiveCategory(id: Id): Promise<void> {
  await setArchived(id, false)
}

/** 依傳入的 id 順序重寫該 kind 的 order */
export async function reorderCategories(
  kind: CategoryKind,
  orderedIds: Id[],
): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    const t = now()
    for (const [index, id] of orderedIds.entries()) {
      const current = await requireCategory(id)
      if (current.kind !== kind) {
        throw new DataError('CATEGORY_KIND_MISMATCH', `分類 ${id} 不是 ${kind}`)
      }
      if (current.order !== index) {
        await db.categories.put({ ...current, order: index, updatedAt: t })
      }
    }
  })
}
