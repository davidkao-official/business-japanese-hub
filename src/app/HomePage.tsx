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

/** Which of the five career stages each mode covers, in the order a learner meets them. */
const JOURNEY: ReadonlyArray<{ mode: ProductModeId; first: number; last: number }> = [
  { mode: 'practice', first: 1, last: 2 },
  { mode: 'learn', first: 3, last: 5 },
  { mode: 'experience', first: 3, last: 4 },
  { mode: 'read', first: 1, last: 5 },
  { mode: 'my-learning', first: 1, last: 5 },
]

/** Outcome of each step in the labelled sample panel; never a learner's own result. */
const SAMPLE_STEP_CORRECT = [true, false, true]

/** Public home (docs/design-system.md §7.1): real material, the career journey, the record, and Plus. */
export function HomePage() {
  const strings = useStrings()
  useDocumentTitle(strings.home.title)
  useFunnelStep('home_viewed')

  return (
    <section className="page home" aria-labelledby="home-title">
      <Hero />
      <Journey />
      <LearningRecord />
      <PlusOffer />
      <Founders />
    </section>
  )
}

function Hero() {
  const locale = useLocale()
  const { hero } = useStrings().home
  const { headline } = hero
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
        <div className="home-hero__actions">
          <Link className="btn btn--primary" to="/practice/web-test/spi">{hero.trySpiSample}</Link>
          <Link className="btn" to="/plus">{hero.aboutPlus}</Link>
        </div>
        <p className="home-hero__note">{hero.sampleSupport}</p>
      </div>
      <Specimen />
    </div>
  )
}

/** One public lesson's own Japanese and explanation, linked to that lesson. */
function Specimen() {
  const { specimen } = useStrings().home
  const lesson = sampleWorkplaceLearnItem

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

function Journey() {
  const locale = useLocale()
  const strings = useStrings()
  const { journey } = strings.home

  return (
    <section className="home-section" aria-labelledby="home-journey-title">
      <h2 id="home-journey-title">{journey.title}</h2>
      <p className="home-section__lead">{journey.lead}</p>
      <div className="home-journey__header" aria-hidden="true">
        <span>{journey.contentLabel}</span>
        {journey.stages.map((stage) => <span key={stage}>{stage}</span>)}
      </div>
      <ul className="home-journey">
        {JOURNEY.map(({ mode, first, last }) => {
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
