import { screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as data from '../../data'
import type { Category, ListCategoriesOptions } from '../../data'
import { CategoriesPage } from './CategoriesPage'
import { makeCategory, renderPage } from './testUtils'

vi.mock('../../data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../data')>()
  return {
    ...actual,
    useCategories: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    archiveCategory: vi.fn(),
    unarchiveCategory: vi.fn(),
    reorderCategories: vi.fn(),
  }
})

const mocked = vi.mocked(data)

let categories: Category[]

beforeEach(() => {
  vi.clearAllMocks()
  categories = [
    makeCategory({ id: 'food', name: '餐飲', icon: '🍜', order: 0 }),
    makeCategory({ id: 'drinks', name: '飲料', icon: '🧋', order: 1 }),
    makeCategory({ id: 'pet', name: '寵物', icon: '🐶', archived: true }),
    makeCategory({ id: 'salary', name: '薪資', kind: 'income', icon: '💼' }),
  ]
  mocked.useCategories.mockImplementation(
    (options: ListCategoriesOptions = {}) =>
      categories.filter((c) => !options.kind || c.kind === options.kind),
  )
  mocked.createCategory.mockResolvedValue(categories[0])
  mocked.updateCategory.mockResolvedValue(categories[0])
  mocked.archiveCategory.mockResolvedValue()
  mocked.unarchiveCategory.mockResolvedValue()
  mocked.reorderCategories.mockResolvedValue()
})

describe('CategoriesPage', () => {
  it('預設顯示支出分類，可切換到收入', async () => {
    const user = userEvent.setup()
    renderPage(<CategoriesPage />)
    const list = screen.getByRole('list', { name: '支出分類' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('已封存（1）')).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: '收入' }))
    expect(mocked.useCategories).toHaveBeenLastCalledWith({
      kind: 'income',
      includeArchived: true,
    })
    const income = screen.getByRole('list', { name: '收入分類' })
    expect(income).toHaveTextContent('薪資')
    expect(screen.queryByText(/已封存/)).not.toBeInTheDocument()
  })

  it('新增收入分類', async () => {
    const user = userEvent.setup()
    renderPage(<CategoriesPage />)
    await user.click(screen.getByRole('radio', { name: '收入' }))
    await user.click(screen.getByRole('button', { name: '新增收入分類' }))
    const dialog = screen.getByRole('dialog', { name: '新增收入分類' })
    await user.type(within(dialog).getByLabelText('名稱'), '利息')
    await user.click(within(dialog).getByRole('radio', { name: '📈' }))
    await user.click(within(dialog).getByRole('radio', { name: '綠' }))
    await user.click(within(dialog).getByRole('button', { name: '儲存' }))
    expect(mocked.createCategory).toHaveBeenCalledWith({
      name: '利息',
      kind: 'income',
      icon: '📈',
      color: 'green',
    })
  })

  it('可輸入自訂 emoji', async () => {
    const user = userEvent.setup()
    renderPage(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: '新增支出分類' }))
    const dialog = screen.getByRole('dialog')
    await user.type(within(dialog).getByLabelText('名稱'), '貓')
    await user.type(within(dialog).getByLabelText('其他 emoji'), '🐈')
    await user.click(within(dialog).getByRole('button', { name: '儲存' }))
    expect(mocked.createCategory).toHaveBeenCalledWith(
      expect.objectContaining({ name: '貓', icon: '🐈' }),
    )
  })

  it('編輯分類：不可改類型，只更新名稱、圖示、顏色', async () => {
    const user = userEvent.setup()
    renderPage(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: /^飲料/ }))
    const dialog = screen.getByRole('dialog', { name: '編輯支出分類' })
    await user.click(within(dialog).getByRole('radio', { name: '☕' }))
    await user.click(within(dialog).getByRole('button', { name: '儲存' }))
    expect(mocked.updateCategory).toHaveBeenCalledWith('drinks', {
      name: '飲料',
      icon: '☕',
      color: 'orange',
    })
  })

  it('封存與取消封存', async () => {
    const user = userEvent.setup()
    renderPage(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: /^餐飲/ }))
    await user.click(screen.getByRole('button', { name: '封存分類' }))
    expect(mocked.archiveCategory).toHaveBeenCalledWith('food')
    await user.click(screen.getByRole('button', { name: '取消封存「寵物」' }))
    expect(mocked.unarchiveCategory).toHaveBeenCalledWith('pet')
  })

  it('同類型最後一個分類不能封存', async () => {
    const user = userEvent.setup()
    renderPage(<CategoriesPage />)
    await user.click(screen.getByRole('radio', { name: '收入' }))
    await user.click(screen.getByRole('button', { name: /^薪資/ }))
    expect(screen.getByRole('button', { name: '封存分類' })).toBeDisabled()
  })

  it('排序只送出目前類型的 id', async () => {
    const user = userEvent.setup()
    renderPage(<CategoriesPage />)
    screen.getByRole('button', { name: '調整「餐飲」的順序' }).focus()
    await user.keyboard('{ArrowDown}')
    expect(mocked.reorderCategories).toHaveBeenCalledWith('expense', [
      'drinks',
      'food',
    ])
  })

  it('沒有分類時顯示空狀態', () => {
    categories = []
    renderPage(<CategoriesPage />)
    expect(screen.getByText('還沒有支出分類')).toBeInTheDocument()
  })
})
