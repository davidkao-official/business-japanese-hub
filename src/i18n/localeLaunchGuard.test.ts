import { describe, expect, it } from 'vitest'
import { LAUNCHED_LOCALES, SUPPORTED_LOCALES } from './locales'
import { enLearningUi, jaLearningUi } from './learningUi'
import { getStrings } from './strings'

describe('locale-launch admission (#205)', () => {
  it('never launches a non-Japanese locale backed by the Japanese fallback copy', () => {
    for (const locale of LAUNCHED_LOCALES) {
      if (locale !== 'ja') expect(getStrings(locale).learningUi, locale).not.toMatchObject(jaLearningUi)
    }
  })

  it('launches all supported locales including English with complete translated learningUi', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(LAUNCHED_LOCALES).toContain(locale)
    }
    expect(getStrings('en').learningUi).not.toMatchObject(jaLearningUi)
    for (const [key, jaValue] of Object.entries(jaLearningUi)) {
      const enValue = enLearningUi[key as keyof typeof enLearningUi]
      expect(typeof enValue, key).toBe(typeof jaValue)
      if (typeof enValue === 'string') {
        expect(enValue.trim().length, key).toBeGreaterThan(0)
        expect(enValue, key).not.toBe(jaValue)
      }
    }
  })
})

