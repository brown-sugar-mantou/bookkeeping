import { render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DataError, today, type NewTransactionInput } from '../../data'
import { EntryForm } from './EntryForm'
import { ACCOUNTS, CATEGORIES, expense } from './testFixtures'

function setup(props: Partial<Parameters<typeof EntryForm>[0]> = {}) {
  const onSubmit = vi.fn<(input: NewTransactionInput) => Promise<void>>(
    async () => {},
  )
  const onClose = vi.fn()
  const user = userEvent.setup()
  render(
    <EntryForm
      accounts={ACCOUNTS}
      categories={CATEGORIES}
      recent={[]}
      onSubmit={onSubmit}
      onClose={onClose}
      {...props}
    />,
  )
  const keypad = screen.getByRole('group', { name: '金額鍵盤' })
  const press = async (...labels: string[]) => {
    for (const l of labels)
      await user.click(within(keypad).getByRole('button', { name: l }))
  }
  return { user, onSubmit, onClose, press }
}

describe('EntryForm', () => {
  it('預設選好分類與帳戶：輸入金額後按儲存即完成', async () => {
    const { press, onSubmit } = setup()
    expect(screen.getByRole('dialog', { name: '記一筆' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '餐飲', pressed: true }),
    ).toBeVisible()
    await press('8', '0', '儲存')
    expect(onSubmit).toHaveBeenCalledWith({
      type: 'expense',
      date: today(),
      amount: 80,
      accountId: 'cash',
      categoryId: 'food',
      note: '',
    })
  })

  it('不顯示已封存的帳戶與分類', () => {
    setup()
    expect(screen.queryByRole('button', { name: '舊分類' })).toBeNull()
    expect(screen.queryByRole('option', { name: /舊卡/ })).toBeNull()
  })

  it('鍵盤可加減，顯示算式與結果', async () => {
    const { press } = setup()
    await press('1', '2', '0', '加', '3', '0', '減', '5')
    expect(screen.getByText('120+30−5')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: '金額' })).toHaveTextContent(
      '$145',
    )
  })

  it('金額為 0 時不能儲存', async () => {
    const { press, onSubmit } = setup()
    await press('儲存')
    expect(screen.getByRole('alert')).toHaveTextContent('請輸入金額')
    await press('5', '減', '5', '儲存')
    expect(screen.getByRole('alert')).toHaveTextContent('金額必須大於 0')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('收入：選分類、改日期與備註', async () => {
    const { user, press, onSubmit } = setup()
    await user.click(screen.getByRole('radio', { name: '收入' }))
    await user.click(screen.getByRole('button', { name: '獎金' }))
    await user.clear(screen.getByLabelText('日期'))
    await user.type(screen.getByLabelText('日期'), '2026-11-30')
    await user.type(screen.getByLabelText('備註'), '年終')
    await user.selectOptions(screen.getByLabelText('帳戶'), 'bank')
    await press('5', '0', '0', '0', '儲存')
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      type: 'income',
      amount: 5000,
      categoryId: 'bonus',
      accountId: 'bank',
      note: '年終',
      date: '2026-11-30',
    })
  })

  it('轉帳：不顯示分類，不能選同一帳戶', async () => {
    const { user, press, onSubmit } = setup()
    await user.click(screen.getByRole('radio', { name: '轉帳' }))
    expect(screen.queryByRole('group', { name: '分類' })).toBeNull()
    await press('3', '0', '0', '儲存')
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'transfer',
        amount: 300,
        accountId: 'cash',
        toAccountId: 'bank',
      }),
    )
  })

  it('轉帳選到相同帳戶時兩邊對調', async () => {
    const { user, press, onSubmit } = setup()
    await user.click(screen.getByRole('radio', { name: '轉帳' }))
    await user.selectOptions(screen.getByLabelText('轉出'), 'bank')
    expect(screen.getByLabelText('轉入')).toHaveValue('cash')
    await user.selectOptions(screen.getByLabelText('轉入'), 'bank')
    expect(screen.getByLabelText('轉出')).toHaveValue('cash')
    await press('1', '儲存')
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'cash', toAccountId: 'bank' }),
    )
  })

  it('只有一個帳戶時不能轉帳', async () => {
    const { user, press, onSubmit } = setup({ accounts: [ACCOUNTS[0]] })
    await user.click(screen.getByRole('radio', { name: '轉帳' }))
    await press('1', '儲存')
    expect(screen.getByRole('alert')).toHaveTextContent('請選擇轉入帳戶')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('資料層錯誤顯示對應訊息', async () => {
    const onSubmit = vi.fn(async () => {
      throw new DataError('ARCHIVED')
    })
    const { press } = setup({ onSubmit })
    await press('1', '儲存')
    expect(await screen.findByRole('alert')).toHaveTextContent('已封存')
  })

  it('最近使用的分類排在最前面並預選', () => {
    setup({ recent: [expense('t', 'bank', 'transport')] })
    const grid = screen.getByRole('group', { name: '分類' })
    const names = within(grid)
      .getAllByRole('button')
      .map((b) => b.textContent)
    expect(names[0]).toContain('交通')
    expect(
      screen.getByRole('button', { name: '交通', pressed: true }),
    ).toBeVisible()
    expect(screen.getByLabelText('帳戶')).toHaveValue('bank')
  })

  it('編輯：帶入原值、可沿用已封存的帳戶與分類，也可刪除', async () => {
    const tx = expense('t', 'old', 'gone', { amount: 250, note: '舊的' })
    const onDelete = vi.fn(async () => {})
    const { user, press, onSubmit } = setup({ transaction: tx, onDelete })
    expect(screen.getByRole('dialog', { name: '編輯交易' })).toBeInTheDocument()
    expect(screen.getByRole('status', { name: '金額' })).toHaveTextContent(
      '$250',
    )
    expect(
      screen.getByRole('button', { name: '舊分類', pressed: true }),
    ).toBeVisible()
    expect(screen.getByLabelText('帳戶')).toHaveValue('old')
    expect(screen.getByLabelText('備註')).toHaveValue('舊的')

    await press('0', '儲存')
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 2500,
        accountId: 'old',
        categoryId: 'gone',
      }),
    )

    await user.click(screen.getByRole('button', { name: '刪除這筆' }))
    expect(onDelete).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: '確定刪除這筆？' }))
    expect(onDelete).toHaveBeenCalled()
  })

  it('Esc 關閉', async () => {
    const { user, onClose } = setup()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})
