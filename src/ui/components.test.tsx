import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import {
  Amount,
  BottomSheet,
  Button,
  EmptyState,
  IconButton,
  ListGroup,
  ListRow,
  PlusIcon,
  SegmentedControl,
} from '.'

describe('Amount', () => {
  it('支出紅色帶負號、收入綠色帶正號', () => {
    render(
      <>
        <Amount value={150} kind="expense" />
        <Amount value={52000} kind="income" />
      </>,
    )
    expect(screen.getByText('-$150')).toHaveClass('text-expense')
    expect(screen.getByText('+$52,000')).toHaveClass('text-income')
  })

  it('轉帳不帶正負號；中性負數（結餘）顯示紅色負號', () => {
    render(
      <>
        <Amount value={3000} kind="transfer" />
        <Amount value={-1520} />
      </>,
    )
    expect(screen.getByText('$3,000')).toHaveClass('text-transfer')
    expect(screen.getByText('-$1,520')).toHaveClass('text-expense')
  })

  it('unsigned 隱藏收支符號', () => {
    render(<Amount value={150} kind="expense" unsigned />)
    expect(screen.getByText('$150')).toBeInTheDocument()
  })
})

describe('Button / IconButton', () => {
  it('觸控區至少 44×44（min-h-11 / size-11）', () => {
    render(
      <>
        <Button>儲存</Button>
        <IconButton label="新增">
          <PlusIcon />
        </IconButton>
      </>,
    )
    expect(screen.getByRole('button', { name: '儲存' })).toHaveClass(
      'min-h-11',
      'min-w-11',
    )
    expect(screen.getByRole('button', { name: '新增' })).toHaveClass('size-11')
  })

  it('預設 type="button"，不會意外送出表單', () => {
    render(<Button>儲存</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
  })
})

describe('ListRow', () => {
  it('有 onClick 時整列是按鈕', async () => {
    const onClick = vi.fn()
    render(
      <ListGroup header="設定">
        <ListRow title="分類管理" onClick={onClick} />
        <ListRow title="版本" trailing="0.1.0" />
      </ListGroup>,
    )
    await userEvent.click(screen.getByRole('button', { name: '分類管理' }))
    expect(onClick).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: /版本/ })).toBeNull()
    expect(screen.getByRole('heading', { name: '設定' })).toBeInTheDocument()
  })

  it('有 to 時是連結', () => {
    render(
      <MemoryRouter>
        <ul>
          <ListRow title="帳戶管理" to="/settings/accounts" />
        </ul>
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: '帳戶管理' })).toHaveAttribute(
      'href',
      '/settings/accounts',
    )
  })
})

describe('SegmentedControl', () => {
  function Demo() {
    const [v, setV] = useState<'expense' | 'income'>('expense')
    return (
      <SegmentedControl
        label="交易類型"
        value={v}
        onChange={setV}
        options={[
          { value: 'expense', label: '支出' },
          { value: 'income', label: '收入' },
        ]}
      />
    )
  }

  it('以 radio 群組呈現並可切換', async () => {
    render(<Demo />)
    expect(screen.getByRole('radiogroup', { name: '交易類型' })).toBeVisible()
    expect(screen.getByRole('radio', { name: '支出' })).toBeChecked()
    await userEvent.click(screen.getByText('收入'))
    expect(screen.getByRole('radio', { name: '收入' })).toBeChecked()
  })
})

describe('EmptyState', () => {
  it('顯示標題、說明與動作', () => {
    render(
      <EmptyState
        icon="🧾"
        title="這個月還沒有記帳"
        description="點下方按鈕記一筆"
        action={<Button>記一筆</Button>}
      />,
    )
    expect(screen.getByText('這個月還沒有記帳')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '記一筆' })).toBeInTheDocument()
  })
})

describe('BottomSheet', () => {
  function Demo({ onClose }: { onClose?: () => void }) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          打開
        </button>
        <BottomSheet
          open={open}
          onClose={() => {
            onClose?.()
            setOpen(false)
          }}
          title="記一筆"
        >
          <input aria-label="備註" />
        </BottomSheet>
      </>
    )
  }

  it('開啟時是有名稱的 modal 對話框，並鎖住背景捲動', async () => {
    render(<Demo />)
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: '打開' }))
    const dialog = screen.getByRole('dialog', { name: '記一筆' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveFocus()
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('按 Esc 關閉，焦點回到原本的按鈕', async () => {
    render(<Demo />)
    const opener = screen.getByRole('button', { name: '打開' })
    await userEvent.click(opener)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })

  it('點背景或關閉按鈕會關閉', async () => {
    const onClose = vi.fn()
    render(<Demo onClose={onClose} />)
    await userEvent.click(screen.getByRole('button', { name: '打開' }))
    await userEvent.click(screen.getByTestId('sheet-backdrop'))
    expect(onClose).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: '打開' }))
    await userEvent.click(screen.getByRole('button', { name: '關閉' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('Tab 鍵焦點留在面板內', async () => {
    render(<Demo />)
    await userEvent.click(screen.getByRole('button', { name: '打開' }))
    await userEvent.tab()
    expect(screen.getByRole('button', { name: '關閉' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('textbox', { name: '備註' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: '關閉' })).toHaveFocus()
  })
})
