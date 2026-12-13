/** 只取第一個字素（emoji 可能由多個碼位組成） */
export function firstGrapheme(text: string): string {
  const segmenter = new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' })
  for (const { segment } of segmenter.segment(text.trim())) return segment
  return ''
}
