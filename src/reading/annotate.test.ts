import { describe, expect, it } from 'vitest'
import { annotateSource, locateLogicLabels, noteMark } from './annotate'

describe('annotateSource', () => {
  it('marks only the first verbatim occurrence and keeps the source text intact', () => {
    const source = ['売上は増加した。', '売上原価と売上の差を見る。']
    const { paragraphs, notes } = annotateSource(source, ['売上', '売上原価', '粗利'])
    expect(notes).toEqual([1, 2, undefined])
    expect(paragraphs).toEqual([
      [{ text: '売上', note: 1 }, { text: 'は増加した。' }],
      [{ text: '売上原価', note: 2 }, { text: 'と売上の差を見る。' }],
    ])
    expect(paragraphs.map((segments) => segments.map((segment) => segment.text).join(''))).toEqual(source)
  })

  it('gives overlapping text to the longer term and looks further for the shorter one', () => {
    const { paragraphs, notes } = annotateSource(['顧客対応の後、対応を記録する。'], ['対応', '顧客対応'])
    expect(notes).toEqual([1, 2])
    expect(paragraphs[0]!.filter((segment) => segment.note)).toEqual([{ text: '顧客対応', note: 2 }, { text: '対応', note: 1 }])
  })

  it('numbers notes across the circled character ranges', () => {
    expect([1, 20, 21, 35, 36, 50, 51].map(noteMark)).toEqual(['①', '⑳', '㉑', '㉟', '㊱', '㊿', '(51)'])
  })
})

describe('locateLogicLabels', () => {
  const source = ['現在、回答に平均三日を要している。まず分類表を作成する。', 'これにより、回答時間を短縮する。']

  it('labels the paragraph that contains the text verbatim, in source order', () => {
    expect(locateLogicLabels(source, [
      { label: '施策', japaneseText: 'まず分類表を作成する。' },
      { label: '現状と課題', japaneseText: '回答に平均三日を要している。' },
      { label: '効果', japaneseText: 'これにより、回答時間を短縮する。' },
    ])).toEqual([['現状と課題', '施策'], ['効果']])
  })

  it('leaves out text that is abridged, absent, repeated in the source, or already labelled', () => {
    expect(locateLogicLabels(source, [
      { label: '施策と効果', japaneseText: 'これにより、回答時間を短縮し…' },
      { label: '説明のみ' },
      { label: '重複', japaneseText: '回答' },
      { label: '現状と課題', japaneseText: '平均三日' },
      { label: '現状と課題', japaneseText: '現在、' },
    ])).toEqual([['現状と課題'], []])
  })
})
