import { Link } from 'react-router-dom'
import { useStrings } from '../i18n/strings'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { workplaceLearnCatalog } from './catalog'
import type { WorkplaceLearnCatalogEntry } from './types'
import { ItemCard } from './shared'
import './workplace-learn.css'

export function WorkplaceVocabularyIndexPage({ catalogEntries = workplaceLearnCatalog }: { catalogEntries?: readonly WorkplaceLearnCatalogEntry[] }) {
  const strings = useStrings()
  useDocumentTitle(`${strings.workplaceLearn.vocabularyIndexTitle} — ${strings.learningModes.modes.learn.title} — ${strings.app.name}`)
  const entries = catalogEntries.filter((entry) => entry.kind === 'vocabulary')
  return (
    <section className="page workplace-learn" aria-labelledby="workplace-vocabulary-index-title">
      <Link className="workplace-learn__back" to="/learn">← {strings.workplaceLearn.backToLearn}</Link>
      <div className="workplace-learn__intro workplace-learn__intro--compact">
        <p className="workplace-learn__eyebrow">{strings.workplaceLearn.vocabularyLabel}</p>
        <h1 className="page__title" id="workplace-vocabulary-index-title">{strings.workplaceLearn.vocabularyIndexTitle}</h1>
        <p className="page__lead">{strings.workplaceLearn.vocabularyIndexLead}</p>
      </div>
      {entries.length ? <div className="workplace-learn__grid">{entries.map((entry) => <ItemCard key={entry.id} entry={entry} strings={strings} />)}</div> : <p className="workplace-learn__empty">{strings.workplaceLearn.vocabularyEmpty}</p>}
    </section>
  )
}
