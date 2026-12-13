import { useEffect, useState, type ReactNode } from 'react'
import { Button, cx } from '../../ui'
import { PIN_MAX_LENGTH, PIN_MIN_LENGTH } from './pin'

export type PinPadProps = {
  title: ReactNode
  /** 標題下方說明；error 優先顯示 */
  message?: ReactNode
  error?: ReactNode
  /** 固定位數時輸入滿就自動送出；不給則可輸入 4–6 位並按「確定」 */
  length?: number
  /** 送出 PIN；回傳後清空輸入 */
  onSubmit: (pin: string) => void | Promise<void>
  disabled?: boolean
  /** 鍵盤下方的額外動作，例如「忘記 PIN？」「取消」 */
  footer?: ReactNode
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

/** iOS 風格的 PIN 數字鍵盤。也可用實體鍵盤輸入數字與 Backspace。 */
export function PinPad({
  title,
  message,
  error,
  length,
  onSubmit,
  disabled = false,
  footer,
}: PinPadProps) {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const maxLength = length ?? PIN_MAX_LENGTH
  const inactive = disabled || busy

  async function submit(pin: string) {
    setBusy(true)
    try {
      await onSubmit(pin)
    } finally {
      setBusy(false)
      setValue('')
    }
  }

  function press(digit: string) {
    if (inactive || value.length >= maxLength) return
    const next = value + digit
    setValue(next)
    if (length !== undefined && next.length === length) void submit(next)
  }

  function backspace() {
    if (inactive) return
    setValue((v) => v.slice(0, -1))
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') backspace()
      else if (
        e.key === 'Enter' &&
        length === undefined &&
        value.length >= PIN_MIN_LENGTH
      )
        void submit(value)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const dots = length ?? Math.max(PIN_MIN_LENGTH, value.length)

  return (
    <div className="flex flex-col items-center px-6 pt-8 pb-safe-4">
      <h2 className="text-title-2 font-semibold text-fg">{title}</h2>
      <p
        role={error ? 'alert' : undefined}
        className={cx(
          'mt-2 min-h-6 text-center text-callout',
          error ? 'text-danger' : 'text-muted',
        )}
      >
        {error ?? message}
      </p>
      <div
        className="my-6 flex gap-4"
        role="img"
        aria-label={`已輸入 ${value.length} 位`}
      >
        {Array.from({ length: dots }, (_, i) => (
          <span
            key={i}
            className={cx(
              'size-3.5 rounded-full border-2 border-fg',
              i < value.length && 'bg-fg',
            )}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-x-6 gap-y-4">
        {KEYS.map((k) => (
          <PadKey
            key={k}
            label={k}
            onClick={() => press(k)}
            disabled={inactive}
          >
            {k}
          </PadKey>
        ))}
        {length === undefined ? (
          <button
            type="button"
            onClick={() => void submit(value)}
            disabled={inactive || value.length < PIN_MIN_LENGTH}
            className="flex size-18 items-center justify-center rounded-full text-headline text-brand disabled:opacity-30"
          >
            確定
          </button>
        ) : (
          <span />
        )}
        <PadKey label="0" onClick={() => press('0')} disabled={inactive}>
          0
        </PadKey>
        <button
          type="button"
          aria-label="刪除"
          onClick={backspace}
          disabled={inactive || value.length === 0}
          className="flex size-18 items-center justify-center rounded-full text-title-2 text-fg disabled:opacity-30"
        >
          ⌫
        </button>
      </div>
      {footer && (
        <div className="mt-6 flex flex-col items-center">{footer}</div>
      )}
    </div>
  )
}

function PadKey({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-18 items-center justify-center rounded-full bg-fill text-title text-fg transition-opacity active:opacity-50 disabled:opacity-60"
    >
      {children}
    </button>
  )
}

/** 給 PinPad footer 用的純文字按鈕 */
export function PinPadLink(props: {
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Button variant="plain" onClick={props.onClick}>
      {props.children}
    </Button>
  )
}
