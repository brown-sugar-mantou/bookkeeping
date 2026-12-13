import type { InputHTMLAttributes } from 'react'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
}

/** 有標籤的單行輸入框；字級 16px 以上，避免 iOS 自動放大。 */
export function TextField({ label, ...rest }: TextFieldProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-footnote text-muted">{label}</span>
      <input
        {...rest}
        className="min-h-11 w-full rounded-xl bg-fill px-3 text-callout text-fg placeholder:text-muted"
      />
    </label>
  )
}
