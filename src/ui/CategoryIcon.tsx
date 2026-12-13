import { categoryColor } from './colors'
import { cx } from './cx'

export type CategoryIconSize = 'sm' | 'md' | 'lg'

const SIZE: Record<CategoryIconSize, string> = {
  sm: 'size-7 text-base', // 28：列表內
  md: 'size-9 text-xl', // 36：列表主圖示
  lg: 'size-12 text-2xl', // 48：分類格
}

export type CategoryIconProps = {
  /** emoji，例如 "🍜"（Category.icon） */
  icon: string
  /** 色名，例如 "orange"（Category.color） */
  color?: string | null
  size?: CategoryIconSize
  /** 有文字說明時為裝飾（預設）；單獨出現時請給 label */
  label?: string
  className?: string
}

/** 分類／帳戶圖示：淡色圓底 + emoji。 */
export function CategoryIcon({
  icon,
  color,
  size = 'md',
  label,
  className,
}: CategoryIconProps) {
  const c = categoryColor(color)
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full leading-none',
        SIZE[size],
        className,
      )}
      style={{
        backgroundColor: `color-mix(in srgb, ${c} 22%, transparent)`,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${c} 35%, transparent)`,
      }}
    >
      {icon}
    </span>
  )
}

export type ColorDotProps = {
  color?: string | null
  className?: string
}

/** 實心色點：圖例、顏色選擇器。 */
export function ColorDot({ color, className }: ColorDotProps) {
  return (
    <span
      aria-hidden="true"
      className={cx('inline-block size-3 shrink-0 rounded-full', className)}
      style={{ backgroundColor: categoryColor(color) }}
    />
  )
}
