import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import type { Account, Category } from '../../data'

export function renderPage(ui: ReactNode) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

const base = { createdAt: 0, updatedAt: 0, deletedAt: null }

export function makeAccount(
  overrides: Partial<Account> & { id: string },
): Account {
  return {
    ...base,
    name: overrides.id,
    type: 'bank',
    currency: 'TWD',
    initialBalance: 0,
    icon: null,
    color: null,
    order: 0,
    archived: false,
    ...overrides,
  }
}

export function makeCategory(
  overrides: Partial<Category> & { id: string },
): Category {
  return {
    ...base,
    name: overrides.id,
    kind: 'expense',
    icon: '🍜',
    color: 'orange',
    order: 0,
    archived: false,
    builtinKey: null,
    ...overrides,
  }
}
