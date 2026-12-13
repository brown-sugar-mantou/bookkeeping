import { notImplemented } from './notImplemented'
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

/** 依 kind（支出在前）再依 order 排序；不含軟刪除 */
export async function listCategories(
  options: ListCategoriesOptions = {},
): Promise<Category[]> {
  notImplemented(options)
}

/** 含已封存的分類，供舊交易顯示名稱與圖示 */
export async function getCategory(id: Id): Promise<Category | undefined> {
  notImplemented(id)
}

/** 新分類排在同 kind 最後 */
export async function createCategory(
  input: NewCategoryInput,
): Promise<Category> {
  notImplemented(input)
}

export async function updateCategory(
  id: Id,
  patch: CategoryPatch,
): Promise<Category> {
  notImplemented(id, patch)
}

/** 封存：不再出現在記帳選單，舊交易照常顯示 */
export async function archiveCategory(id: Id): Promise<void> {
  notImplemented(id)
}

export async function unarchiveCategory(id: Id): Promise<void> {
  notImplemented(id)
}

/** 依傳入的 id 順序重寫該 kind 的 order */
export async function reorderCategories(
  kind: CategoryKind,
  orderedIds: Id[],
): Promise<void> {
  notImplemented(kind, orderedIds)
}
