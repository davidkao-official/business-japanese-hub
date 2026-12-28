/** A run of source text; `note` is the number of the vocabulary note it opens. */
export type SourceSegment = { text: string; note?: number }

/**
 * Marks the first verbatim occurrence of each vocabulary term (design-system §4.4):
 * a term the source does not contain exactly stays unmarked. Longer terms claim
 * their text first, so a shorter term never splits one. Notes are numbered in
 * vocabulary order; `notes[index]` is undefined for an unmarked entry.
 */
export function annotateSource(
  paragraphs: readonly string[],
  terms: readonly string[],
): { paragraphs: SourceSegment[][]; notes: (number | undefined)[] } {
  const found = new Map<number, { paragraph: number; start: number; end: number }>()
  const longestFirst = terms.map((term, index) => ({ term, index })).sort((left, right) => right.term.length - left.term.length)
  for (const { term, index } of longestFirst) {
    const match = findFree(paragraphs, term, [...found.values()])
    if (match) found.set(index, match)
  }

  let count = 0
  const notes = terms.map((_, index) => found.has(index) ? ++count : undefined)
  return {
    notes,
    paragraphs: paragraphs.map((text, paragraph) => {
      const segments: SourceSegment[] = []
      let position = 0
      const matches = [...found].filter(([, match]) => match.paragraph === paragraph).sort(([, left], [, right]) => left.start - right.start)
      for (const [index, { start, end }] of matches) {
        if (start > position) segments.push({ text: text.slice(position, start) })
        segments.push({ text: text.slice(start, end), note: notes[index] })
        position = end
      }
      if (position < text.length) segments.push({ text: text.slice(position) })
      return segments
    }),
  }
}

function findFree(
  paragraphs: readonly string[],
  term: string,
  taken: readonly { paragraph: number; start: number; end: number }[],
) {
  for (const [paragraph, text] of paragraphs.entries()) {
    for (let start = text.indexOf(term); start !== -1; start = text.indexOf(term, start + 1)) {
      const end = start + term.length
      if (!taken.some((match) => match.paragraph === paragraph && start < match.end && match.start < end)) return { paragraph, start, end }
    }
  }
  return undefined
}

/**
 * Places each logic point's label on the paragraph that contains its Japanese text
 * verbatim (design-system §7.8). A text the source does not contain exactly, or
 * contains more than once, gets no label, and a paragraph shows a label once.
 * `labels[paragraph]` is in source order.
 */
export function locateLogicLabels(
  paragraphs: readonly string[],
  points: readonly { label: string; japaneseText?: string }[],
): string[][] {
  const placed = paragraphs.map(() => [] as { label: string; start: number }[])
  for (const { label, japaneseText } of points) {
    if (!japaneseText) continue
    const matches = paragraphs.flatMap((text, paragraph) => {
      const starts: { paragraph: number; start: number }[] = []
      for (let start = text.indexOf(japaneseText); start !== -1; start = text.indexOf(japaneseText, start + 1)) starts.push({ paragraph, start })
      return starts
    })
    if (matches.length !== 1) continue
    const [{ paragraph, start }] = matches as [{ paragraph: number; start: number }]
    if (!placed[paragraph]!.some((entry) => entry.label === label)) placed[paragraph]!.push({ label, start })
  }
  return placed.map((entries) => entries.sort((left, right) => left.start - right.start).map((entry) => entry.label))
}

/** ① to ㊿ as real characters, so Japanese line breaking applies to them. */
export function noteMark(note: number): string {
  if (note <= 20) return String.fromCodePoint(0x2460 + note - 1)
  if (note <= 35) return String.fromCodePoint(0x3251 + note - 21)
  if (note <= 50) return String.fromCodePoint(0x32b1 + note - 36)
  return `(${note})`
}
