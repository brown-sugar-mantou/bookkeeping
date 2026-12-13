import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('App', () => {
  it('預設顯示首頁與四個分頁', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: '首頁' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: '主要分頁' })
    for (const label of ['首頁', '明細', '報表', '設定']) {
      expect(nav).toHaveTextContent(label)
    }
  })

  it('點分頁會切換頁面並改變 hash', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('link', { name: /報表/ }))
    expect(screen.getByRole('heading', { name: '報表' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#/reports')
  })

  it('設定頁可以打開安裝教學', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('link', { name: /設定/ }))
    await user.click(screen.getByRole('link', { name: '安裝教學' }))
    expect(
      screen.getByRole('heading', { name: '把「記帳」加入主畫面' }),
    ).toBeInTheDocument()
  })
})
