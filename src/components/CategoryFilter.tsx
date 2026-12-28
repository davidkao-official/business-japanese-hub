import { useRef, type ReactNode } from 'react'
import { useStrings } from '../i18n/strings'

export type CategorySelection<T extends string> = T | 'all'

/**
 * Category buttons with the number of published items in each, for a catalog
 * list. Categories with items come first. An empty selection shows the caller's
 * message and a way back to the full list; `children` render otherwise.
 */
export function CategoryFilter<T extends string>({
  label, allLabel, categories, entries, selected, onSelect, emptyCategory, emptyCatalog, children,
}: {
  label: string
  allLabel: string
  categories: readonly { id: T; label: string }[]
  entries: readonly { category: T }[]
  selected: CategorySelection<T>
  onSelect: (selection: CategorySelection<T>) => void
  emptyCategory: string
  emptyCatalog: string
  children: ReactNode
}) {
  const strings = useStrings().catalogFilter
  const allRef = useRef<HTMLButtonElement>(null)
  const options = categories.map((category) => ({
    ...category,
    count: entries.filter((entry) => entry.category === category.id).length,
  }))
  const empty = options.filter((option) => option.count === 0)

  function categoryButton(option: typeof options[number]) {
    return (
      <button className="btn" type="button" key={option.id} aria-pressed={selected === option.id} onClick={() => onSelect(option.id)}>
        {option.label} <span className="category-filter__count">{strings.count(option.count)}</span>
      </button>
    )
  }

  const selectedCount = selected === 'all' ? entries.length : options.find((option) => option.id === selected)?.count ?? 0

  return (
    <>
      <div className="category-filter" role="group" aria-label={label}>
        <button className="btn" type="button" ref={allRef} aria-pressed={selected === 'all'} onClick={() => onSelect('all')}>
          {allLabel} <span className="category-filter__count">{strings.count(entries.length)}</span>
        </button>
        {options.filter((option) => option.count > 0).map(categoryButton)}
        {empty.length > 0 && (
          <details className="category-filter__more">
            <summary>{strings.more}</summary>
            <div>{empty.map(categoryButton)}</div>
          </details>
        )}
      </div>
      {selectedCount > 0 ? children : (
        <div className="category-empty">
          <p role="status">{entries.length > 0 ? emptyCategory : emptyCatalog}</p>
          {entries.length > 0 && (
            <button
              className="btn"
              type="button"
              onClick={() => {
                onSelect('all')
                // This button leaves the page with the empty state.
                allRef.current?.focus()
              }}
            >
              {strings.showAll}
            </button>
          )}
        </div>
      )}
    </>
  )
}
