import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PlusPrice } from '../components/PlusPrice'
import { useLocale, useStrings } from '../i18n/strings'
import { useFunnelStep } from '../lib/analytics/funnel'
import { usePlusCheckoutRevision } from '../lib/membership/usePlusCheckoutRevision'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { sampleWorkplaceLearnItem } from '../workplace-learn/sample'
import { PRODUCT_MODE_BY_ID, type ProductModeId } from './productModes'
import { PublicProfileCard } from './PublicProfileCard'
import { COFOUNDER_PROFILE, FOUNDER_PROFILE } from './storefrontProfiles'

type JourneyFilterKey = 'all' | 'jobhunt' | 'workplace' | 'pro'
type DemoTabIndex = 0 | 1 | 2
type ReadingGlossKey = 'kakae' | 'mottomo'

/** Which of the five career stages each mode covers, in the order a learner meets them. */
const JOURNEY: ReadonlyArray<{
  mode: ProductModeId
  first: number
  last: number
  groups: ReadonlyArray<Exclude<JourneyFilterKey, 'all'>>
}> = [
  { mode: 'practice', first: 1, last: 2, groups: ['jobhunt'] },
  { mode: 'learn', first: 3, last: 5, groups: ['workplace', 'pro'] },
  { mode: 'experience', first: 3, last: 4, groups: ['workplace'] },
  { mode: 'read', first: 1, last: 5, groups: ['jobhunt', 'workplace', 'pro'] },
  { mode: 'my-learning', first: 1, last: 5, groups: ['jobhunt', 'workplace', 'pro'] },
]

/** Outcome of each step in the labelled sample panel; never a learner's own result. */
const SAMPLE_STEP_CORRECT = [true, false, true]

/** Public home: interactive zero-login preview, N1 pain points, filterable journey, record, Plus, FAQ, and founders. */
export function HomePage() {
  const strings = useStrings()
  useDocumentTitle(strings.home.title)
  useFunnelStep('home_viewed')

  return (
    <section className="page home" aria-labelledby="home-title">
      <Hero />
      <PainPoints />
      <Journey />
      <LearningRecord />
      <PlusOffer />
      <HomeFaq />
      <Founders />
    </section>
  )
}

function Hero() {
  const locale = useLocale()
  const { hero, demo } = useStrings().home
  const { headline } = hero
  const [activeTab, setActiveTab] = useState<DemoTabIndex>(0)
  const accessibleHeadline = [
    headline.opening,
    headline.examJapanese,
    headline.afterExam,
    headline.beforeWorkplace,
    ...headline.workplaceJapanese,
    headline.ending,
  ].join('')
  // Inline-block phrase atoms bypass kinsoku at their boundaries. Keep an
  // opening bracket with the following words, never with the preceding atom.
  const opensWorkplaceQuote = headline.beforeWorkplace.endsWith('「')
  const beforeWorkplace = opensWorkplaceQuote
    ? headline.beforeWorkplace.slice(0, -1)
    : headline.beforeWorkplace

  return (
    <div className="home-hero">
      <div className="home-hero__copy">
        <p className="home-hero__badge">{hero.badge}</p>
        <h1 className="home-hero__title" id="home-title" lang={locale} aria-label={accessibleHeadline}>
          <span className="phrase">
            {headline.opening}{headline.examJapanese}{headline.afterExam}
          </span>
          <span className="phrase">{beforeWorkplace}</span>
          {headline.workplaceJapanese.map((phrase, index) => (
            <span className="phrase" key={phrase}>
              {index === 0 && opensWorkplaceQuote ? '「' : null}
              <mark className="marker">{phrase}</mark>
              {index === headline.workplaceJapanese.length - 1 ? headline.ending : null}
            </span>
          ))}
        </h1>
        <p className="home-hero__support">{hero.support}</p>
        <div className="home-hero__pills" role="tablist" aria-label={demo.badge}>
          {demo.tabs.map((label, index) => {
            const tabIndex = index as DemoTabIndex
            const selected = activeTab === tabIndex
            return (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`home-demo-pill${selected ? ' home-demo-pill--active' : ''}`}
                onClick={() => setActiveTab(tabIndex)}
              >
                {label}
              </button>
            )
          })}
        </div>
        <div className="home-hero__actions">
          <Link className="btn btn--primary" to="/practice/web-test/spi">{hero.trySpiSample}</Link>
          <Link className="btn" to="/plus">{hero.aboutPlus}</Link>
        </div>
        <p className="home-hero__note">{hero.sampleSupport}</p>
      </div>
      <InteractiveSpecimen activeTab={activeTab} />
    </div>
  )
}

/** Interactive hero stage: starts on the real public workplace lesson and lets visitors try N1+ reading glosses & SPI. */
function InteractiveSpecimen({ activeTab }: { activeTab: DemoTabIndex }) {
  const { specimen, demo } = useStrings().home
  const lesson = sampleWorkplaceLearnItem
  const [glossKey, setGlossKey] = useState<ReadingGlossKey>('mottomo')
  const [selectedSpi, setSelectedSpi] = useState<number | null>(null)

  if (activeTab === 0) {
    return (
      <figure className="home-specimen" aria-labelledby="home-specimen-source">
        <p className="home-panel__label">
          <strong>{specimen.label}</strong> <span lang="ja">{lesson.skill}</span>
        </p>
        <blockquote className="material" lang="ja">{lesson.whatToSayJapanese}</blockquote>
        <div className="home-specimen__explanation">
          <p className="home-panel__label"><strong>{specimen.explanation}</strong></p>
          <p lang="ja">{lesson.whyItWorksJa}</p>
        </div>
        <figcaption>
          <span id="home-specimen-source">{specimen.source}</span>
          <Link className="home-link" lang={lesson.titleLanguage} to={`/learn/workplace/${lesson.slug}`}>{lesson.title}</Link>
        </figcaption>
      </figure>
    )
  }

  if (activeTab === 1) {
    const activeGloss = demo.readingGlosses[glossKey]
    return (
      <div className="home-specimen home-specimen--interactive">
        <p className="home-panel__label">
          <strong>{demo.badge}</strong> <span>{demo.readingTag}</span>
        </p>
        <p className="home-demo__hint">{demo.readingHint}</p>
        <blockquote className="material" lang="ja">
          2027年の世界経済は、地政学リスクという下振れ要因
          <button
            type="button"
            className="home-gloss-trigger"
            aria-pressed={glossKey === 'kakae'}
            onClick={() => setGlossKey('kakae')}
          >
            {demo.readingGlosses.kakae.term}
          </button>
          大規模なAI設備投資が景気の下支えとなり、底堅い推移が見込まれている。
          <button
            type="button"
            className="home-gloss-trigger"
            aria-pressed={glossKey === 'mottomo'}
            onClick={() => setGlossKey('mottomo')}
          >
            {demo.readingGlosses.mottomo.term}
          </button>
          市場の関心は「投資回収の確度」へと軸足を移しつつある。
        </blockquote>
        <div className="home-gloss-card">
          <p className="home-gloss-card__term" lang="ja">
            <strong>{activeGloss.term}</strong>
            <span>（{activeGloss.reading}）</span>
          </p>
          <p className="home-gloss-card__usage">{activeGloss.usage}</p>
          <p className="home-gloss-card__others">{activeGloss.others}</p>
        </div>
        <Link className="home-link" to="/read">{demo.readingCta}</Link>
      </div>
    )
  }

  const chosenChoice = selectedSpi !== null ? demo.spiChoices[selectedSpi] : null

  return (
    <div className="home-specimen home-specimen--interactive">
      <p className="home-panel__label">
        <strong>{demo.badge}</strong> <span>{demo.spiTag}</span>
      </p>
      <p className="material home-demo__prompt" lang="ja">{demo.spiPromptJa}</p>
      <div className="home-demo__choices">
        {demo.spiChoices.map((choice, index) => {
          const isSelected = selectedSpi === index
          const statusClass = selectedSpi === null
            ? ''
            : choice.correct
              ? ' home-demo__choice--ok'
              : isSelected
                ? ' home-demo__choice--ng'
                : ''
          return (
            <button
              key={choice.label}
              type="button"
              className={`home-demo__choice${statusClass}`}
              aria-pressed={isSelected}
              onClick={() => setSelectedSpi(index)}
            >
              <span className="home-demo__choice-key">{choice.label}</span>
              <span lang="ja">{choice.textJa}</span>
            </button>
          )
        })}
      </div>
      {chosenChoice && (
        <div
          className={`home-demo__feedback ${chosenChoice.correct ? 'home-demo__feedback--ok' : 'home-demo__feedback--ng'}`}
          role="status"
        >
          <p className="home-demo__feedback-title">
            {chosenChoice.correct ? demo.spiCorrectLabel : demo.spiIncorrectLabel}
          </p>
          <p>{demo.spiExplanation}</p>
        </div>
      )}
      <Link className="home-link" to="/practice/web-test/spi">{demo.spiCta}</Link>
    </div>
  )
}

function PainPoints() {
  const { pains } = useStrings().home

  return (
    <section className="home-section" aria-labelledby="home-pains-title">
      <p className="home-section__eyebrow">{pains.eyebrow}</p>
      <h2 id="home-pains-title">{pains.title}</h2>
      <div className="home-pains">
        {pains.items.map((item) => (
          <article className="home-pain-card" key={item.tag}>
            <span className="home-pain-card__tag">{item.tag}</span>
            <p className="home-pain-card__quote">{item.quote}</p>
            <p className="home-pain-card__solution">{item.solution}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

function Journey() {
  const locale = useLocale()
  const strings = useStrings()
  const { journey } = strings.home
  const [filter, setFilter] = useState<JourneyFilterKey>('all')

  const filterKeys: ReadonlyArray<JourneyFilterKey> = ['all', 'jobhunt', 'workplace', 'pro']
  const visibleItems = filter === 'all'
    ? JOURNEY
    : JOURNEY.filter((item) => item.groups.includes(filter))

  return (
    <section className="home-section" aria-labelledby="home-journey-title">
      <div className="home-journey__top">
        <div>
          <h2 id="home-journey-title">{journey.title}</h2>
          <p className="home-section__lead">{journey.lead}</p>
        </div>
        <div className="home-journey__filters" role="group" aria-label={journey.contentLabel}>
          {filterKeys.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              className={`home-filter-pill${filter === key ? ' home-filter-pill--active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {journey.filters[key]}
            </button>
          ))}
        </div>
      </div>
      <div className="home-journey__header" aria-hidden="true">
        <span>{journey.contentLabel}</span>
        {journey.stages.map((stage) => <span key={stage}>{stage}</span>)}
      </div>
      <ul className="home-journey">
        {visibleItems.map(({ mode, first, last }) => {
          const label = strings.learningModes.modes[mode].title
          const content = journey.contents[mode]
          return (
            <li key={mode}>
              <Link className="home-journey__row" to={PRODUCT_MODE_BY_ID[mode].href}>
                <span className="home-journey__content">
                  <span className="home-journey__mode" lang={label === PRODUCT_MODE_BY_ID[mode].label ? 'en' : locale}>{label}</span>
                  <span className="home-journey__name">{content.title}</span>
                </span>
                <span className="home-journey__stages">
                  {last - first === journey.stages.length - 1
                    ? journey.allStages
                    : journey.stages.slice(first - 1, last).join('・')}
                </span>
                <span className="home-journey__summary" data-stages={`${first}-${last}`}>{content.summary}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function LearningRecord() {
  const strings = useStrings()
  const { record } = strings.home
  const ui = strings.learningUi

  return (
    <section className="home-section home-split" aria-labelledby="home-record-title">
      <div>
        <h2 id="home-record-title">{record.title}</h2>
        <p className="home-section__lead">{record.lead}</p>
        <ol className="home-questions">
          {strings.plus.questions.map(({ question }) => <li key={question}>{question}</li>)}
        </ol>
      </div>
      <figure className="home-record" aria-labelledby="home-record-notice">
        <p className="home-panel__label">
          <strong>{record.panelLabel}</strong> <span>{ui.webNonverbal}・{ui.webCategoryPercentageProfitLoss}</span>
        </p>
        <p className="home-record__notice" id="home-record-notice">{record.sampleNotice}</p>
        <p>{record.panelBody}</p>
        <ol className="home-record__steps">
          {record.steps.map((step, index) => (
            <li key={step.name}>
              <span className="home-record__step">{step.name}</span>
              <span>{step.prompt}</span>
              <span className={`home-record__result home-record__result--${SAMPLE_STEP_CORRECT[index] ? 'ok' : 'ng'}`}>
                <span aria-hidden="true">{SAMPLE_STEP_CORRECT[index] ? '〇' : '×'}</span>{' '}
                {SAMPLE_STEP_CORRECT[index] ? ui.answerCorrect : ui.answerIncorrect}
              </span>
            </li>
          ))}
        </ol>
        <figcaption>{record.panelNote}</figcaption>
      </figure>
    </section>
  )
}

function PlusOffer() {
  const strings = useStrings()
  const checkoutOpen = usePlusCheckoutRevision() !== null

  return (
    <section className="home-section home-split" aria-labelledby="home-plus-title">
      <div>
        <h2 id="home-plus-title">Business Japanese Hub Plus</h2>
        <p className="home-section__lead">{strings.plus.lead}</p>
        <Link className="btn home-section__action" to="/plus">{strings.home.comparePlus}</Link>
      </div>
      <PlusPrice checkoutOpen={checkoutOpen} />
    </section>
  )
}

function HomeFaq() {
  const { faq } = useStrings().home
  const [openIndex, setOpenIndex] = useState<number>(0)

  return (
    <section className="home-section" aria-labelledby="home-faq-title">
      <p className="home-section__eyebrow">{faq.eyebrow}</p>
      <h2 id="home-faq-title">{faq.title}</h2>
      <div className="home-faq">
        {faq.items.map((item, index) => {
          const isOpen = openIndex === index
          return (
            <div className="home-faq__item" key={item.question}>
              <button
                type="button"
                className="home-faq__trigger"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : index)}
              >
                <span>{item.question}</span>
                <span className="home-faq__icon" aria-hidden="true">{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen && <p className="home-faq__answer">{item.answer}</p>}
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Founders() {
  const strings = useStrings()
  const { founders } = strings.home

  return (
    <section className="home-section" aria-labelledby="home-founders-title">
      <h2 id="home-founders-title">{strings.learningUi.aboutFoundersEyebrow}</h2>
      <p className="home-section__lead">{founders.lead}</p>
      <Link className="home-link" to="/about">{founders.aboutLink}</Link>
      <div className="home-founders">
        <PublicProfileCard profile={FOUNDER_PROFILE} />
        <PublicProfileCard profile={COFOUNDER_PROFILE} />
      </div>
    </section>
  )
}
