import type { ReactNode } from 'react'

export interface ChoiceRowProps {
  type: 'radio' | 'checkbox'
  /** Display order; the visible A, B, C… key carries no answer meaning. */
  index: number
  name: string
  value: string
  checked: boolean
  onChange: () => void
  children: ReactNode
}

/** Select-mode answer option (docs/design-system.md §6): a native input behind a 52px row. */
export function ChoiceRow({ type, index, name, value, checked, onChange, children }: ChoiceRowProps) {
  return (
    <label className="choice-row">
      <input
        className="choice-row__input"
        type={type}
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
      />
      <span className="choice-row__key" data-key={String.fromCharCode(65 + index)} aria-hidden="true" />
      <span className="choice-row__content">{children}</span>
    </label>
  )
}
