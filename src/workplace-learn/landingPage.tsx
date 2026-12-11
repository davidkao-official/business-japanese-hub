import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStrings } from '../i18n/strings'
import { useBookOwned } from '../lib/persistence/useBookState'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { getLearningUnitByLearnSlug, COURSE_CORRECTION_LEARN_SLUG } from '../app/learningUnits'
import { workplaceLearnCatalog } from './catalog'
import type { WorkplaceLearnCatalogEntry, WorkplaceLearnCategory } from './types'
import { ItemCard, renderLearningText } from './shared'
import './workplace-learn.css'

const categoryOrder: WorkplaceLearnCategory[] = ['workplace-communication', 'thinking-problem-solving', 'documents-data', 'meetings-projects', 'workplace-vocabulary']

export function WorkplaceLearnLandingPage({ catalogEntries = workplaceLearnCatalog }: { catalogEntries?: readonly WorkplaceLearnCatalogEntry[] }) {
  const strings = useStrings()
  const [selectedCategory, setSelectedCategory] = useState<WorkplaceLearnCategory | 'all'>('all')
  useDocumentTitle(`${strings.workplaceLearn.title} — ${strings.app.name}`)
  const entries = selectedCategory === 'all'
    ? catalogEntries
    : catalogEntries.filter((entry) => entry.category === selectedCategory)
  const lesson = getLearningUnitByLearnSlug(COURSE_CORRECTION_LEARN_SLUG)
  const legacyAccess = useBookOwned(lesson?.bookId ?? '')

  return (
    <section className="page workplace-learn" aria-labelledby="workplace-learn-title">
      <div className="workplace-learn__intro">
        <p className="workplace-learn__eyebrow">{strings.learningModes.modes.learn.title} · {strings.learningUi.workplaceLabel}</p>
        <h1 className="page__title" id="workplace-learn-title">{strings.workplaceLearn.title}</h1>
        <p className="page__lead">{strings.workplaceLearn.lead}</p>
        <div className="workplace-learn__browse-links">
          <Link to="/learn/vocabulary">{strings.workplaceLearn.vocabularyIndexLink} <span aria-hidden="true">→</span></Link>
          {lesson && legacyAccess.owned && !legacyAccess.loading && <Link to={`/learn/${COURSE_CORRECTION_LEARN_SLUG}`}>{strings.workplaceLearn.legacyLinkPrefix}{renderLearningText([lesson.gateway.title])} <span aria-hidden="true">→</span></Link>}
        </div>
      </div>

      <section className="workplace-learn__catalog" aria-labelledby="workplace-catalog-heading">
        <div className="workplace-learn__section-heading">
          <div><p className="workplace-learn__eyebrow">{strings.workplaceLearn.categoryKicker}</p><h2 id="workplace-catalog-heading">{strings.workplaceLearn.categoryTitle}</h2></div>
          <Link to="/learn/vocabulary">{strings.workplaceLearn.vocabularyIndexLink}</Link>
        </div>
        <div className="workplace-learn__filters" role="group" aria-label={strings.workplaceLearn.filterLabel}>
          <button type="button" aria-pressed={selectedCategory === 'all'} onClick={() => setSelectedCategory('all')}>{strings.workplaceLearn.allCategories}</button>
          {categoryOrder.map((category) => <button key={category} type="button" aria-pressed={selectedCategory === category} onClick={() => setSelectedCategory(category)}>{strings.workplaceLearn.categories[category]}</button>)}
        </div>
        {entries.length ? <div className="workplace-learn__grid">{entries.map((entry) => <ItemCard key={entry.id} entry={entry} strings={strings} />)}</div> : <p className="workplace-learn__empty">{strings.workplaceLearn.emptyCategory}</p>}
      </section>
    </section>
  )
}
