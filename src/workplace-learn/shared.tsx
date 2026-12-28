import { Link } from 'react-router-dom'
import { useStrings } from '../i18n/strings'
import type { WorkplaceLearnCatalogEntry } from './types'
import type { LearningTextBlock } from '../app/learningUnits'

export function accessLabel(access: WorkplaceLearnCatalogEntry['access'], strings: ReturnType<typeof useStrings>) {
  return access === 'free' ? strings.plus.freeLabel : strings.plus.plusLabel
}

export function ItemCard({ entry, strings }: { entry: WorkplaceLearnCatalogEntry; strings: ReturnType<typeof useStrings> }) {
  const href = entry.kind === 'lesson' ? `/learn/workplace/${entry.slug}` : `/learn/vocabulary/${entry.slug}`
  return (
    <article className="workplace-learn__item">
      <div className="workplace-learn__item-meta">
        <span>{entry.kind === 'lesson' ? strings.workplaceLearn.lessonLabel : strings.workplaceLearn.vocabularyLabel}</span>
        <span className={`workplace-learn__access workplace-learn__access--${entry.access}`}>{accessLabel(entry.access, strings)}</span>
      </div>
      <h3><Link to={href} lang={entry.titleLanguage}>{entry.title}</Link></h3>
      <p lang={entry.leadLanguage}>{entry.lead}</p>
      <Link className="workplace-learn__read-link" to={href}>{strings.workplaceLearn.openItem} <span aria-hidden="true">→</span></Link>
    </article>
  )
}

export function renderLearningText(segments: LearningTextBlock) {
  return segments.map((segment, index) => <span key={`${segment.lang}-${index}`} lang={segment.lang}>{segment.text}</span>)
}
