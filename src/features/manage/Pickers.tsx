import type { CategoryColor } from '../../data'
import { CATEGORY_COLORS, categoryColor, cx } from '../../ui'
import { firstGrapheme } from './text'

const OPTION_BASE =
  'flex min-h-11 min-w-11 items-center justify-center rounded-full transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'
const SELECTED = 'ring-2 ring-brand ring-offset-2 ring-offset-surface-2'

interface IconPickerProps {
  label: string
  options: readonly string[]
  value: string | null
  onChange: (icon: string | null) => void
  /** 有給時多一個「預設」選項，選了回傳 null，按鈕上顯示這個圖示 */
  defaultIcon?: string
}

export function IconPicker({
  label,
  options,
  value,
  onChange,
  defaultIcon,
}: IconPickerProps) {
  const custom = value !== null && !options.includes(value) ? value : ''
  return (
    <fieldset>
      <legend className="mb-2 text-footnote text-muted">{label}</legend>
      <div
        role="radiogroup"
        aria-label={label}
        className="grid grid-cols-7 gap-2"
      >
        {defaultIcon !== undefined && (
          <IconOption
            icon={defaultIcon}
            name="預設"
            checked={value === null}
            onSelect={() => onChange(null)}
          />
        )}
        {options
          .filter((icon) => icon !== defaultIcon)
          .map((icon) => (
            <IconOption
              key={icon}
              icon={icon}
              name={icon}
              checked={value === icon}
              onSelect={() => onChange(icon)}
            />
          ))}
      </div>
      <label className="mt-3 flex items-center gap-3">
        <span className="shrink-0 text-subhead text-muted">其他 emoji</span>
        <input
          type="text"
          value={custom}
          placeholder="輸入一個 emoji"
          onChange={(event) => {
            const icon = firstGrapheme(event.target.value)
            if (icon) onChange(icon)
          }}
          className="min-h-11 w-full rounded-xl bg-fill px-3 text-callout text-fg"
        />
      </label>
    </fieldset>
  )
}

function IconOption({
  icon,
  name,
  checked,
  onSelect,
}: {
  icon: string
  name: string
  checked: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      aria-label={name}
      onClick={onSelect}
      className={cx(
        OPTION_BASE,
        'aspect-square bg-fill text-xl',
        checked && SELECTED,
      )}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  )
}

interface ColorPickerProps {
  label: string
  value: CategoryColor | null
  onChange: (color: CategoryColor | null) => void
  /** 允許「不設定」 */
  allowNone?: boolean
}

export function ColorPicker({
  label,
  value,
  onChange,
  allowNone = false,
}: ColorPickerProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-footnote text-muted">{label}</legend>
      <div
        role="radiogroup"
        aria-label={label}
        className="grid grid-cols-7 gap-2"
      >
        {allowNone && (
          <button
            type="button"
            role="radio"
            aria-checked={value === null}
            aria-label="不設定"
            onClick={() => onChange(null)}
            className={cx(
              OPTION_BASE,
              'border border-dashed border-separator text-caption text-muted',
              value === null && SELECTED,
            )}
          >
            無
          </button>
        )}
        {CATEGORY_COLORS.map(({ key, label: name }) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={value === key}
            aria-label={name}
            onClick={() => onChange(key)}
            className={cx(OPTION_BASE, value === key && SELECTED)}
            style={{ backgroundColor: categoryColor(key) }}
          />
        ))}
      </div>
    </fieldset>
  )
}
