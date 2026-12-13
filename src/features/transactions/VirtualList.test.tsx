import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { VirtualList } from './VirtualList'

const items = Array.from({ length: 10_000 }, (_, i) => i)

describe('VirtualList', () => {
  it('10,000 筆只畫出可視範圍附近的列，並以總高度撐開', () => {
    render(
      <VirtualList
        aria-label="測試"
        items={items}
        itemKey={(i) => String(i)}
        itemHeight={() => 50}
        renderItem={(i) => <span>第 {i} 列</span>}
      />,
    )
    const list = screen.getByRole('list', { name: '測試' })
    expect(list.style.height).toBe('500000px')
    const rendered = screen.getAllByRole('listitem')
    // 可視 800 + 預畫 400 = 1200px → 24 列
    expect(rendered.length).toBeLessThan(40)
    expect(screen.getByText('第 0 列')).toBeInTheDocument()
  })

  it('捲動後換成該位置的列', () => {
    render(
      <VirtualList
        aria-label="測試"
        items={items}
        itemKey={(i) => String(i)}
        itemHeight={(i) => (i % 2 ? 60 : 40)}
        renderItem={(i) => <span>第 {i} 列</span>}
      />,
    )
    const scroller = screen.getByRole('list', { name: '測試' }).parentElement!
    // 每兩列 100px，捲到 250,000px 約是第 5,000 列
    scroller.scrollTop = 250_000
    fireEvent.scroll(scroller)
    expect(screen.queryByText('第 0 列')).not.toBeInTheDocument()
    expect(screen.getByText('第 5000 列')).toBeInTheDocument()
    const row = screen.getByText('第 5000 列').parentElement!
    expect(row.style.top).toBe('250000px')
    expect(screen.getAllByRole('listitem').length).toBeLessThan(40)
  })
})
