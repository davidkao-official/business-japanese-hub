import { matchPath } from 'react-router-dom'

/**
 * The five user-facing learning modes are the platform IA contract. They are
 * navigation/presentation labels, not evidence IDs or a shared runtime schema.
 */
export const PRODUCT_MODES = [
  {
    id: 'learn',
    label: 'Learn',
    href: '/learn',
  },
  {
    id: 'read',
    label: 'Read',
    href: '/read',
  },
  {
    id: 'practice',
    label: 'Practice',
    href: '/practice',
  },
  {
    id: 'my-learning',
    label: 'My Learning',
    href: '/my-learning',
  },
  {
    id: 'experience',
    label: 'Experience',
    href: '/experience',
  },
] as const

export type ProductModeId = (typeof PRODUCT_MODES)[number]['id']

export const PRODUCT_MODE_BY_ID: Record<ProductModeId, (typeof PRODUCT_MODES)[number]> =
  Object.fromEntries(PRODUCT_MODES.map((mode) => [mode.id, mode])) as Record<
    ProductModeId,
    (typeof PRODUCT_MODES)[number]
  >

/**
 * Route ownership for the shell's current-mode cue. A mode owns its list and
 * every route below it; Books and the Library are Read's long-form surfaces
 * (docs/product-contract.md §4.2), so they keep Read current.
 */
const MODE_ROUTE_ROOTS: ReadonlyArray<{ mode: ProductModeId; path: string; end: boolean }> = [
  ...PRODUCT_MODES.map((mode) => ({ mode: mode.id, path: mode.href, end: false })),
  { mode: 'read', path: '/books', end: false },
  { mode: 'read', path: '/library', end: true },
]

/** The single mode that owns `pathname`, or null outside the five modes. */
export function productModeForPath(pathname: string): ProductModeId | null {
  return MODE_ROUTE_ROOTS.find(({ path, end }) => matchPath({ path, end }, pathname))?.mode ?? null
}
