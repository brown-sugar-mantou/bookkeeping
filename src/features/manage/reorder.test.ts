import { describe, expect, it } from 'vitest'
import { moveItem, sameOrder, targetIndex } from './reorder'
import { firstGrapheme } from './text'

describe('moveItem', () => {
  it('往下與往上移動', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c'])
  })

  it('不改動原陣列', () => {
    const list = ['a', 'b']
    moveItem(list, 0, 1)
    expect(list).toEqual(['a', 'b'])
  })
})

describe('targetIndex', () => {
  const centers = [25, 75, 125, 175]

  it('沒移動或移動不到半列時留在原位', () => {
    expect(targetIndex(centers, 1, 0)).toBe(1)
    expect(targetIndex(centers, 1, 20)).toBe(1)
    expect(targetIndex(centers, 1, -20)).toBe(1)
  })

  it('越過其他列的中心點就換位', () => {
    expect(targetIndex(centers, 0, 60)).toBe(1)
    expect(targetIndex(centers, 0, 160)).toBe(3)
    expect(targetIndex(centers, 3, -110)).toBe(1)
  })

  it('拖出列表範圍時停在頭尾', () => {
    expect(targetIndex(centers, 2, -999)).toBe(0)
    expect(targetIndex(centers, 1, 999)).toBe(3)
  })
})

describe('sameOrder', () => {
  it('比較順序', () => {
    expect(sameOrder(['a', 'b'], ['a', 'b'])).toBe(true)
    expect(sameOrder(['a', 'b'], ['b', 'a'])).toBe(false)
    expect(sameOrder(['a'], ['a', 'b'])).toBe(false)
  })
})

describe('firstGrapheme', () => {
  it('只取第一個 emoji（含組合字元）', () => {
    expect(firstGrapheme('🐶🐱')).toBe('🐶')
    expect(firstGrapheme(' 👨‍👩‍👧 ')).toBe('👨‍👩‍👧')
    expect(firstGrapheme('🏋️‍♀️x')).toBe('🏋️‍♀️')
    expect(firstGrapheme('  ')).toBe('')
  })
})
