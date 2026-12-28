/**
 * Family glyph (docs/design-system.md §4.7). Both frontends draw the same mark;
 * the accessible name belongs to the control or text beside it.
 */
export function BrandGlyph() {
  return (
    <span className="brand__glyph" aria-hidden="true">
      <svg viewBox="0 0 32 32" focusable="false">
        <rect className="brand__marker" x="10" y="14" width="12" height="5" />
        <path className="brand__bracket" d="M8 7h7v2.6h-4.4V16H8z" />
        <path className="brand__bracket" d="M24 25h-7v-2.6h4.4V16H24z" />
      </svg>
    </span>
  )
}
