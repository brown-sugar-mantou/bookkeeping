import { useId } from 'react'
import { cx } from './cx'

export type SegmentedOption<T extends string> = {
  value: T
  label: string
}

export type SegmentedControlProps<T extends string> = {
  options: readonly SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  /** 螢幕閱讀器用的群組名稱，例如「交易類型」 */
  label: string
  className?: string
}

/** 分段切換，例如「支出／收入／轉帳」。以 radio 群組實作，可用鍵盤操作。 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: SegmentedControlProps<T>) {
  const name = useId()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx('flex rounded-[0.625rem] bg-fill p-0.5', className)}
    >
      {options.map((opt) => {
        const checked = opt.value === value
        return (
          <label
            key={opt.value}
            className={cx(
              'relative flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg px-3 text-subhead font-semibold transition-colors select-none',
              'has-focus-visible:outline-2 has-focus-visible:outline-brand',
              checked ? 'bg-selected text-fg shadow-sm' : 'text-muted',
            )}
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={checked}
              onChange={() => onChange(opt.value)}
              className="sr-only"
            />
            {opt.label}
          </label>
        )
      })}
    </div>
  )
}
