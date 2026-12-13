import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from './cx'

export type ButtonVariant = 'primary' | 'secondary' | 'plain' | 'danger'
export type ButtonSize = 'md' | 'lg'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-on-brand active:opacity-80',
  secondary: 'bg-fill text-brand active:opacity-70',
  plain: 'text-brand active:opacity-50',
  danger: 'bg-fill text-danger active:opacity-70',
}

const SIZES: Record<ButtonSize, string> = {
  // 觸控區至少 44×44 pt（Apple HIG）
  md: 'min-h-11 min-w-11 px-4 text-body',
  lg: 'min-h-[50px] min-w-11 px-5 text-headline',
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  /** 撐滿整行寬度 */
  block?: boolean
  icon?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  icon,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-opacity select-none',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
        'disabled:pointer-events-none disabled:opacity-40',
        VARIANTS[variant],
        SIZES[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}

export type IconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label'
> & {
  /** 必填：螢幕閱讀器念出的名稱 */
  label: string
  children: ReactNode
  /** filled：灰色圓底；plain：只有圖示 */
  variant?: 'plain' | 'filled'
}

/** 只有圖示的按鈕，固定 44×44 pt 觸控區。 */
export function IconButton({
  label,
  variant = 'plain',
  type = 'button',
  className,
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-brand transition-opacity active:opacity-50',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
        'disabled:pointer-events-none disabled:opacity-40',
        variant === 'filled' && 'bg-fill text-muted',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
