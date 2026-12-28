import { useStrings, getActiveLocale } from '../i18n/strings'
import type { LearningUiStrings } from '../i18n/learningUi'
import { useEffect, useRef, useState } from 'react'
import type { ReactElement, ReactNode, RefObject } from 'react'
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom'
import catalogDocument from '../practice-web-test/released-discovery-catalog.json'
import {
  findPracticeDiscoveryCategory,
  findPracticeDiscoveryDomain,
  findPracticeDiscoveryFamily,
  practiceDiscoveryCategoryLabel,
  practiceDiscoveryFamilyLabel,
  validatePracticeDiscoveryCatalog,
  type PracticeDiscoveryCategory,
  type PracticeDiscoveryDomain,
  type PracticeDiscoveryFamily,
  type PracticeDiscoveryMode,
} from '../practice-web-test/discoveryCatalog'
import { trackFunnelStep, useFunnelStep } from '../lib/analytics/funnel'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { NotFoundPage } from './NotFoundPage'
import { useAuth } from '@business-japanese-hub/platform-auth'
import { fetchPracticePayload, submitPracticeAttempt, type PracticeAttemptInput } from '../practice-web-test/client'
import { resolveQuestionCheckpoints, scoreAnswer, selectableQuestions, scoreQuestion, supportOverlay, type RunnerResponse, type RuntimeQuestion } from '../practice-web-test/runtime'
import type { PracticeRepresentation } from '../practice-web-test/contract'
import type { PracticeRuntimePayload } from '../content-delivery/privatePracticeQuestionBank'
import type { PracticeAnswer } from '../practice-web-test/contract'
import { FREE_SPI_SAMPLE_CONTENT_ID, FREE_SPI_SAMPLE_REVISION } from '../practice-web-test/freeSample'
import { freeSpiSamplePayload } from '../practice-web-test/freeSpiSamplePayload'
import { discoveryFreeSampleCount, freeSampleCount, nextFreeSampleUnit, nextPracticeUnit } from '../practice-web-test/freeSampleUnits'
import { MIXED_PRACTICE_MODE, MIXED_SET_SIZE, selectMixedQuestions } from '../practice-web-test/mixedSet'
import { AuthPanel } from '../components/AuthPanel'
import { ChoiceRow } from '../components/ui/ChoiceRow'
import { formatStopwatch, readStopwatchEnabled, WebTestStopwatch, writeStopwatchEnabled, type WebTestStopwatchHandle } from '../components/WebTestStopwatch'
import { WebTestReviewEntry } from './WebTestReviewEntry'

const catalog = validatePracticeDiscoveryCatalog(catalogDocument) ? catalogDocument : null



type RunnerPersistence = 'pending' | 'saved' | 'failed' | 'signed-out' | 'forbidden' | 'missing' | 'stale' | 'invalid' | 'invalid-response-time' | 'not-saved-sample'
/** Persistence states after which the learner may move on to the next question. */
const SETTLED_PERSISTENCE: ReadonlySet<string> = new Set(['saved', 'invalid-response-time', 'not-saved-sample'])
type RunnerAnswer = { questionId: string; questionVersion: number; correct: boolean; category: string; checkpointMeasured: number; checkpointMisses: number; elapsedMs: number; persistence: RunnerPersistence }
type RunnerQuestionIdentity = { id: string; version: number }
type RunnerRetryContext = {
  scopeKey: string
  answerIndex: number
  questionPrefix: RunnerQuestionIdentity[]
  checkpointIdentities: RunnerQuestionIdentity[]
  answers: RunnerAnswer[]
}

function sameQuestionIdentities(left: RunnerQuestionIdentity[], right: RunnerQuestionIdentity[]): boolean {
  return left.length === right.length && left.every((identity, index) =>
    identity.id === right[index]?.id && identity.version === right[index]?.version)
}

function labelForFamily(testFamily: string): string {
  return catalog ? practiceDiscoveryFamilyLabel(catalog.releaseIdentity.contentId, testFamily) ?? '' : ''
}

function labelForCategory(
  testFamily: string,
  domain: PracticeDiscoveryDomain['domain'],
  category: PracticeDiscoveryCategory,
): string {
  return catalog
    ? practiceDiscoveryCategoryLabel(catalog.releaseIdentity.contentId, testFamily, domain, category.category, getActiveLocale()) ?? ''
    : ''
}

/** Resolves a mixed-set result's category label from the release catalog. */
function labelForAnswerCategory(testFamily: string, category: string): string {
  const family = catalog ? findPracticeDiscoveryFamily(catalog, testFamily) : undefined
  for (const domain of family?.domains ?? []) {
    const match = domain.categories.find((candidate) => candidate.category === category)
    if (match) return labelForCategory(testFamily, domain.domain, match)
  }
  return category
}

function titleFor(...parts: string[]): string {
  return `${parts.join('｜')} — Business Japanese Hub`
}

function CatalogUnavailable() {
  return <NotFoundPage />
}

/** Plain focus centres a block taller than the screen, which hides its first lines. */
function focusFromTop(element: HTMLElement): void {
  element.focus({ preventScroll: true })
  element.scrollIntoView({ block: 'start', behavior: 'instant' })
}

function reloadCurrentDocument(): void {
  globalThis.location.reload()
}

/** Keeps the Web Test route description scoped to its mounted route lifetime. */
function useWebTestDescription(): void {
  const descriptionText = useStrings().learningUi.webDescription
  useEffect(() => {
    const existing = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const description = existing ?? document.createElement('meta')
    const created = existing === null
    if (created) {
      description.name = 'description'
      document.head.append(description)
    }
    const previous = description.content
    description.content = descriptionText
    return () => {
      if (created) description.remove()
      else description.content = previous
    }
  }, [descriptionText])
}

/** Learners see their review first; visitors see the units first. Keyed so a session change moves the entry without remounting it. */
function withReviewEntry(signedIn: boolean, pickers: ReactElement[]) {
  const review = <WebTestReviewEntry key="review" />
  return signedIn ? [review, ...pickers] : [...pickers, review]
}

export function WebTestHubPage() {
  const ui = useStrings().learningUi
  useDocumentTitle(ui.webDocumentTitle)
  useWebTestDescription()
  return <WebTestCatalog />
}

/** The SPI unit list behind both /practice and /practice/web-test, so it counts the view for either route. */
export function WebTestCatalog({ practiceEntry = false }: { practiceEntry?: boolean }) {
  const ui = useStrings().learningUi
  const { user } = useAuth()
  useFunnelStep('spi_viewed')
  if (!catalog) return <CatalogUnavailable />

  return (
    <section className="page web-test-hub web-test-hub--picker" lang={getActiveLocale()} aria-labelledby="web-test-hub-title">
      <div className="web-test-hub__intro">
        <p className="product-mode-page__eyebrow" lang={getActiveLocale()}>{ui.webEyebrow}</p>
        <h1 className="page__title" id="web-test-hub-title">{ui.webTitle}</h1>
        <p className="page__lead">
          {practiceEntry ? ui.practiceModeBody : ui.webLead}</p>
        <p className="web-test-hub__explainer-hint">
          <Link to="/practice/web-test/about-spi">{ui.webExplainerLink}</Link>
        </p>
      </div>

      {withReviewEntry(Boolean(user), catalog.families.map((family) => (
        <UnitPicker key={family.testFamily} family={family} title={ui.webChooseFamilyUnit(labelForFamily(family.testFamily))} />
      )))}

      {practiceEntry && <Link className="page__action" to="/practice/web-test">{ui.webOpenPractice}</Link>}
      <p className="web-test-hub__disclaimer">
        {ui.webDisclaimer}</p>
    </section>
  )
}

/** Every released unit of a family, startable without opening its domain first (D11). */
function UnitPicker({ family, title }: { family: PracticeDiscoveryFamily; title: string }) {
  const ui = useStrings().learningUi
  const idPrefix = `web-test-${family.testFamily}`

  return (
    <section className="web-test-hub__families" aria-labelledby={`${idPrefix}-units`}>
      <h2 id={`${idPrefix}-units`}>{title}</h2>
      <p>{ui.webInventory(releasedCount(family), discoveryFreeSampleCount(family))}</p>
      <p className="web-test-hub__inventory-note">{ui.webInventoryNote}</p>
      <div className="web-test-hub__domains">
        {family.domains.map((domain) => (
          <section key={domain.domain} className="web-test-hub__domain" aria-labelledby={`${idPrefix}-${domain.domain}`}>
            <h3 id={`${idPrefix}-${domain.domain}`}>{domain.domain === 'verbal' ? ui.webVerbal : ui.webNonverbal}</h3>
            <p>{ui.webInventory(releasedCount(domain), discoveryFreeSampleCount(family, domain))}</p>
            <ul>
              {domain.categories.map((category) => {
                const unitId = `${idPrefix}-${domain.domain}-${category.category}`
                return (
                  <li className="web-test-hub__unit" key={category.category}>
                    <div>
                      <p className="web-test-hub__unit-title" id={unitId}>{labelForCategory(family.testFamily, domain.domain, category)}</p>
                      <p>{ui.webInventory(category.releasedCount, freeSampleCount(family.testFamily, domain.domain, category.category))}</p>
                    </div>
                    <div className="web-test-hub__mode-list">
                      {category.modes.map((mode) => (
                        <Link
                          key={mode}
                          className="btn"
                          id={`${unitId}-${mode}`}
                          aria-labelledby={`${unitId}-${mode} ${unitId}`}
                          to={runnerEntryHref(family.testFamily, domain.domain, category.category, mode)}
                        >
                          {mode === 'untimed-learning' ? ui.webUntimed : ui.webTimed}
                        </Link>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
      <h3>{ui.webMixedSectionTitle}</h3>
      <Link className="web-test-hub__family-link" to={`/practice/web-test/${family.testFamily}/mixed`}>
        <span className="web-test-hub__family-title">{ui.webMixedTitle}</span>
        <span>{ui.webMixedEntryBody(MIXED_SET_SIZE)}</span>
        <span>{ui.webMixedEntryAction}</span>
      </Link>
    </section>
  )
}

export function WebTestFamilyPage() {
  const ui = useStrings().learningUi
  const { user } = useAuth()

  const { family: familyParam } = useParams()
  const family = catalog && findPracticeDiscoveryFamily(catalog, familyParam)
  useDocumentTitle(family ? titleFor(labelForFamily(family.testFamily), ui.webTitle) : ui.pageNotFound)
  useFunnelStep('spi_viewed', Boolean(family))
  if (!catalog || !family) return <CatalogUnavailable />

  return (
    <section className="page web-test-hub web-test-hub--picker" lang={getActiveLocale()} aria-labelledby="web-test-family-page-title">
      <div className="web-test-hub__intro">
        <p className="product-mode-page__eyebrow" lang={getActiveLocale()}>{ui.practicePrefix} {labelForFamily(family.testFamily)}</p>
        <h1 className="page__title" id="web-test-family-page-title">{labelForFamily(family.testFamily)}</h1>
        <p className="page__lead">{ui.webCategoryLead}</p>
        <p className="web-test-hub__explainer-hint">
          <Link to="/practice/web-test/about-spi">{ui.webExplainerLink}</Link>
        </p>
      </div>
      {withReviewEntry(Boolean(user), [<UnitPicker key="units" family={family} title={ui.webChooseCategory} />])}
      <Link className="page__action btn btn--secondary" to="/practice/web-test">{ui.webBackToTests}</Link>
    </section>
  )
}

export function WebTestCategoryPage() {
  const ui = useStrings().learningUi

  const { family: familyParam, domain: domainParam } = useParams()
  const family = catalog && findPracticeDiscoveryFamily(catalog, familyParam)
  const domain = catalog && findPracticeDiscoveryDomain(catalog, familyParam, domainParam)
  useDocumentTitle(
    family && domain
      ? titleFor((domain.domain === 'verbal' ? ui.webVerbal : ui.webNonverbal), labelForFamily(family.testFamily), ui.webTitle)
      : ui.pageNotFound,
  )
  useFunnelStep('spi_viewed', Boolean(family && domain))
  if (!catalog || !family || !domain) return <CatalogUnavailable />

  return (
    <section className="page web-test-hub" lang={getActiveLocale()} aria-labelledby="web-test-category-page-title">
      <div className="web-test-hub__intro">
        <p className="product-mode-page__eyebrow" lang={getActiveLocale()}>{ui.practicePrefix} {labelForFamily(family.testFamily)} · {(domain.domain === 'verbal' ? ui.webVerbal : ui.webNonverbal)}</p>
        <h1 className="page__title" id="web-test-category-page-title">{(domain.domain === 'verbal' ? ui.webVerbal : ui.webNonverbal)}</h1>
        <p className="page__lead">{ui.webCategoryLead}</p>
      </div>
      <section className="web-test-hub__families" aria-labelledby="web-test-category-title">
        <h2 id="web-test-category-title">{ui.webChooseCategory}</h2>
        <ul>
          {domain.categories.map((category) => (
            <li className="web-test-hub__unit" key={category.category}>
              <div>
                <h3 className="web-test-hub__unit-title">{labelForCategory(family.testFamily, domain.domain, category)}</h3>
                <p>{ui.webInventory(category.releasedCount, freeSampleCount(family.testFamily, domain.domain, category.category))}</p>
              </div>
              <ul className="web-test-hub__mode-list">
                {category.modes.map((mode) => (
                  <li key={mode}>
                    <Link className="btn" to={runnerEntryHref(family.testFamily, domain.domain, category.category, mode)}>
                      {(mode === 'untimed-learning' ? ui.webUntimed : ui.webTimed)}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>
      <Link className="page__action btn btn--secondary" to={`/practice/web-test/${family.testFamily}`}>{ui.webBackToDomains}</Link>
    </section>
  )
}

/**
 * Stable direct-load handoff for #116. It names a released selection but does
 * not fetch, render, or infer access to proprietary question content.
 */
export function WebTestRunnerEntryPage() {
  return <WebTestRunnerEntry />
}

/** Cross-category SPI set (#204): the same runner over a mixed question draw. */
export function WebTestMixedRunnerPage() {
  return <WebTestRunnerEntry mixed />
}

function WebTestRunnerEntry({ mixed = false }: { mixed?: boolean }) {
  const ui = useStrings().learningUi

  const { family: familyParam, domain: domainParam, category: categoryParam } = useParams()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const mode = mixed ? MIXED_PRACTICE_MODE : searchParams.get('mode')
  const reviewQuestionId = mixed ? null : searchParams.get('review')
  const reviewVersionParam = mixed ? null : searchParams.get('reviewVersion')
  const reviewVersion = reviewVersionParam === null ? null : Number(reviewVersionParam)
  const hasReviewParams = !mixed && (searchParams.has('review') || searchParams.has('reviewVersion'))
  const validReview = mixed || !hasReviewParams || (
    searchParams.has('review') && searchParams.has('reviewVersion') &&
    typeof reviewQuestionId === 'string' && reviewQuestionId.length > 0 && reviewQuestionId.length <= 128 && reviewQuestionId.trim() === reviewQuestionId &&
    reviewVersion !== null && Number.isSafeInteger(reviewVersion) && reviewVersion > 0
  )
  // Unknown query parameters (tracking, share links) are ignored: only the
  // parameters this runner consumes are validated.
  const validSearch = mixed || (validReview && searchParams.has('mode'))
  const family = catalog && findPracticeDiscoveryFamily(catalog, familyParam)
  const domain = mixed ? undefined : catalog && findPracticeDiscoveryDomain(catalog, familyParam, domainParam)
  const category = mixed ? undefined : catalog && findPracticeDiscoveryCategory(catalog, familyParam, domainParam, categoryParam)
  const validMode = mixed || (typeof mode === 'string' && Boolean(category?.modes.includes(mode as PracticeDiscoveryMode)))
  const selectionDomain = mixed ? 'mixed' : domain?.domain ?? ''
  const selectionCategory = mixed ? 'mixed' : category?.category ?? ''
  const { user, loading: authLoading, getAccessToken } = useAuth()
  const [state, setState] = useState<RunnerState>({ kind: 'idle' })
  const [index, setIndex] = useState(0)
  const [response, setResponse] = useState<RunnerResponse>('')
  const [answers, setAnswers] = useState<RunnerAnswer[]>([])
  const [runNumber, setRunNumber] = useState(0)
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null)
  const [lastExplanation, setLastExplanation] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ question: RuntimeQuestion; correct: boolean } | null>(null)
  const [checkpointIndex, setCheckpointIndex] = useState<number | null>(null)
  const [checkpointResponse, setCheckpointResponse] = useState<RunnerResponse>('')
  const [checkpointFeedback, setCheckpointFeedback] = useState<boolean | null>(null)
  const [persistence, setPersistence] = useState<'idle' | RunnerPersistence>('idle')
  const [retryAvailable, setRetryAvailable] = useState(false)
  // Client-only stopwatch: the toggle preference and the frozen per-question
  // stopwatch time of the answer being shown. Neither reaches the attempt API.
  const [stopwatchEnabled, setStopwatchEnabled] = useState(readStopwatchEnabled)
  const [stopwatchAnswer, setStopwatchAnswer] = useState<{ questionId: string; elapsedMs: number } | null>(null)
  const stopwatchHandleRef = useRef<WebTestStopwatchHandle | null>(null)
  const answersRef = useRef<RunnerAnswer[]>([])
  const startedAt = useRef<number>(0)
  const sampleNoticeRef = useRef<HTMLElement>(null)
  const questionHeadingRef = useRef<HTMLHeadingElement>(null)
  const feedbackHeadingRef = useRef<HTMLHeadingElement>(null)
  const completionHeadingRef = useRef<HTMLHeadingElement>(null)
  const checkpointHeadingRef = useRef<HTMLHeadingElement>(null)
  const saveStatusRef = useRef<HTMLDivElement>(null)
  const checkpointAdvanceFocusRef = useRef(false)
  const checkpointResponsesRef = useRef<PracticeAttemptInput['checkpointResponses']>([])
  const lastAttemptRef = useRef<PracticeAttemptInput | null>(null)
  const lastAttemptAnswerIndexRef = useRef<number | null>(null)
  const lastAttemptUserIdRef = useRef<string | null>(null)
  const lastAttemptScopeKeyRef = useRef<string | null>(null)
  const lastAttemptPersistenceRef = useRef<RunnerPersistence | null>(null)
  const retryContextRef = useRef<RunnerRetryContext | null>(null)
  // A mixed run keeps its drawn question identities so an auth-driven effect
  // re-run rebuilds the same set and the pending-attempt retry still validates.
  const mixedSelectionRef = useRef<{ runNumber: number; sets: Map<string, RunnerQuestionIdentity[]> } | null>(null)
  const primaryElapsedMsRef = useRef<number | null>(null)
  const persistenceGenerationRef = useRef(0)
  const userId = user?.id
  const selectionKey = [catalog?.releaseIdentity.revision ?? '', family?.testFamily ?? '', selectionDomain, selectionCategory, mode ?? '', reviewQuestionId ?? '', reviewVersionParam ?? '', userId ?? ''].join('|')
  const selectionScopeKey = [catalog?.releaseIdentity.revision ?? '', family?.testFamily ?? '', selectionDomain, selectionCategory, mode ?? '', reviewQuestionId ?? '', reviewVersionParam ?? ''].join('|')
  const updateAnswers = (update: (current: RunnerAnswer[]) => RunnerAnswer[]) => {
    const next = update(answersRef.current)
    answersRef.current = next
    setAnswers(next)
  }
  useEffect(() => {
    persistenceGenerationRef.current += 1
    let cancelled = false
    if (!catalog || !family || (!mixed && (!domain || !category)) || !validSearch || !validMode) return
    const pendingRetry = lastAttemptRef.current !== null &&
      lastAttemptAnswerIndexRef.current !== null &&
      lastAttemptUserIdRef.current !== null &&
      lastAttemptScopeKeyRef.current === selectionScopeKey &&
      (userId === undefined || userId === lastAttemptUserIdRef.current) &&
      (lastAttemptPersistenceRef.current === 'pending' || lastAttemptPersistenceRef.current === 'failed' || lastAttemptPersistenceRef.current === 'signed-out' || lastAttemptPersistenceRef.current === 'forbidden')
    if (!pendingRetry) {
      lastAttemptRef.current = null
      lastAttemptAnswerIndexRef.current = null
      lastAttemptUserIdRef.current = null
      lastAttemptScopeKeyRef.current = null
      lastAttemptPersistenceRef.current = null
      retryContextRef.current = null
    }
    setRetryAvailable(userId !== undefined && pendingRetry)
    void Promise.resolve().then(async () => {
      if (cancelled) return
      setState({ kind: userId ? 'loading' : 'idle' })
      setIndex(0)
      setResponse('')
      setAnswers([])
      answersRef.current = []
      setFeedback(null)
      setCheckpointIndex(null)
      setCheckpointResponse('')
      setCheckpointFeedback(null)
      setPersistence('idle')
      setLastCorrect(null)
      setLastExplanation(null)
      startedAt.current = 0
      checkpointResponsesRef.current = []
      primaryElapsedMsRef.current = null
      const restoredPersistence = lastAttemptPersistenceRef.current === 'pending' ? 'failed' : lastAttemptPersistenceRef.current ?? 'failed'
      setPersistence(userId && pendingRetry ? restoredPersistence : 'idle')
      if (authLoading) return
      // The public Free sample needs no account; a signed-in owner without Plus
      // (or before the member bank is published) practices and saves it too.
      // A mixed draw is only new when the run changes (entry or restart). Any
      // other effect re-run, such as a token refresh, rebuilds the remembered
      // identities so retained attempts can still be retried.
      const selectQuestions = (candidate: PracticeRuntimePayload, contentId: string): RuntimeQuestion[] => {
        if (!mixed) return selectableQuestions(candidate, family!.testFamily, domain!.domain, category!.category, mode!)
        if (mixedSelectionRef.current?.runNumber !== runNumber) mixedSelectionRef.current = { runNumber, sets: new Map() }
        const sets = mixedSelectionRef.current.sets
        const remembered = sets.get(contentId)
        if (remembered) {
          const byIdentity = new Map<string, RuntimeQuestion>()
          for (const entry of candidate.questionBank.questions) byIdentity.set(`${entry.id}\u0000${entry.version}`, entry)
          const rebuilt = remembered.map(({ id, version }) => byIdentity.get(`${id}\u0000${version}`))
          if (rebuilt.every((entry): entry is RuntimeQuestion => entry !== undefined)) return rebuilt
        }
        const selected = selectMixedQuestions(candidate, family!.testFamily)
        sets.set(contentId, selected.map(({ id, version }) => ({ id, version })))
        return selected
      }
      const sampleQuestions = selectQuestions(freeSpiSamplePayload, FREE_SPI_SAMPLE_CONTENT_ID)
      const sampleReview = reviewQuestionId !== null && sampleQuestions.some((entry) => entry.id === reviewQuestionId)
      const sampleSource: RunnerSource = { contentId: FREE_SPI_SAMPLE_CONTENT_ID, revision: FREE_SPI_SAMPLE_REVISION, freeSample: true }
      const retryOnSample = pendingRetry && lastAttemptRef.current?.contentId === FREE_SPI_SAMPLE_CONTENT_ID
      let payload: PracticeRuntimePayload
      let source: RunnerSource
      if (!userId) {
        // A retained save waits for the same owner to sign in again.
        if (pendingRetry) { setState({ kind: 'signed-out', heldAnswer: true }); return }
        if (sampleQuestions.length === 0) return
        payload = freeSpiSamplePayload
        source = sampleSource
      } else if (sampleReview || retryOnSample) {
        payload = freeSpiSamplePayload
        source = sampleSource
      } else {
        const result = await fetchPracticePayload(catalog.releaseIdentity.contentId, catalog.releaseIdentity.revision, getAccessToken, userId)
        if (cancelled) return
        if (result.kind === 'ok') {
          payload = result.payload
          source = { contentId: catalog.releaseIdentity.contentId, revision: catalog.releaseIdentity.revision, freeSample: false }
        } else if ((result.kind === 'forbidden' || result.kind === 'missing') && reviewQuestionId === null && sampleQuestions.length > 0) {
          payload = freeSpiSamplePayload
          source = sampleSource
        } else {
          setState({ kind: result.kind })
          return
        }
      }
      const questions = selectQuestions(payload, source.contentId)
      if (questions.length === 0) { setState({ kind: 'unavailable' }); return }
      const selectedQuestions = reviewQuestionId === null
        ? questions
        : questions.filter((entry) => entry.id === reviewQuestionId && entry.version === reviewVersion)
      if (selectedQuestions.length === 0) { setState({ kind: 'stale-review' }); return }
      if (selectedQuestions.some((entry) => resolveQuestionCheckpoints(payload, entry) === null)) { setState({ kind: 'unavailable' }); return }
      const retryAttempt = pendingRetry ? lastAttemptRef.current : null
      const retryContext = pendingRetry ? retryContextRef.current : null
      if (retryAttempt && retryContext && retryContext.scopeKey === selectionScopeKey) {
        const retryQuestion = selectedQuestions[retryContext.answerIndex]
        const checkpoints = retryQuestion ? resolveQuestionCheckpoints(payload, retryQuestion) ?? [] : []
        const currentPrefix = selectedQuestions.slice(0, retryContext.answerIndex + 1).map(({ id, version }) => ({ id, version }))
        const checkpointIdentities = checkpoints.map(({ id, version }) => ({ id, version }))
        const checkpointResponses = retryAttempt.checkpointResponses ?? []
        const validCheckpointResponses = checkpointResponses.length === checkpoints.length && checkpointResponses.every((checkpointResponse, checkpointIndex) =>
          checkpointResponse.checkpointId === checkpoints[checkpointIndex]?.id &&
          checkpointResponse.checkpointVersion === checkpoints[checkpointIndex]?.version)
        const validRetryContext = Boolean(retryQuestion &&
          retryQuestion.id === retryAttempt.questionId && retryQuestion.version === retryAttempt.questionVersion &&
          retryContext.answers.length === retryContext.answerIndex + 1 &&
          sameQuestionIdentities(retryContext.questionPrefix, currentPrefix) &&
          sameQuestionIdentities(retryContext.questionPrefix, retryContext.answers.map(({ questionId, questionVersion }) => ({ id: questionId, version: questionVersion }))) &&
          sameQuestionIdentities(retryContext.checkpointIdentities, checkpointIdentities) &&
          validCheckpointResponses)
        if (validRetryContext && retryQuestion) {
          const retryResponse = retryAttempt.answer
          const correct = scoreQuestion(retryQuestion, retryResponse)
          const restoredAnswers = retryContext.answers.map((answer, answerIndex) => answerIndex === retryContext.answerIndex
            ? { ...answer, persistence: restoredPersistence }
            : answer)
          const finalCheckpointResponse = checkpointResponses.at(-1)
          const finalCheckpoint = checkpoints.at(-1)
          setIndex(retryContext.answerIndex)
          setAnswers(restoredAnswers)
          answersRef.current = restoredAnswers
          setResponse(retryResponse)
          setFeedback({ question: retryQuestion, correct })
          setLastCorrect(correct)
          setLastExplanation(retryQuestion.coreExplanation.concise)
          setCheckpointIndex(finalCheckpoint ? checkpoints.length - 1 : null)
          setCheckpointResponse(finalCheckpointResponse?.response ?? '')
          setCheckpointFeedback(finalCheckpoint && finalCheckpointResponse
            ? scoreAnswer(finalCheckpoint.answer, finalCheckpointResponse.response)
            : null)
          checkpointResponsesRef.current = checkpointResponses
          primaryElapsedMsRef.current = retryAttempt.responseTimeMs
          setPersistence(restoredPersistence)
          setRetryAvailable(true)
          startedAt.current = Date.now()
        } else {
          lastAttemptRef.current = null
          lastAttemptAnswerIndexRef.current = null
          lastAttemptUserIdRef.current = null
          lastAttemptScopeKeyRef.current = null
          lastAttemptPersistenceRef.current = null
          retryContextRef.current = null
          setRetryAvailable(false)
          setPersistence('idle')
        }
      } else if (pendingRetry) {
        lastAttemptRef.current = null
        lastAttemptAnswerIndexRef.current = null
        lastAttemptUserIdRef.current = null
        lastAttemptScopeKeyRef.current = null
        lastAttemptPersistenceRef.current = null
        retryContextRef.current = null
        setRetryAvailable(false)
        setPersistence('idle')
      }
      setState({ kind: 'ready', payload: payload, questions: selectedQuestions, selectionKey, source })
      if (!(pendingRetry && retryContextRef.current) && selectedQuestions[0]?.answer.input.kind === 'ordering') setResponse(selectedQuestions[0].answer.input.choices.map((choice) => choice.id))
      startedAt.current = Date.now()
    })
    return () => { cancelled = true; persistenceGenerationRef.current += 1 }
  }, [authLoading, userId, getAccessToken, selectionKey, selectionScopeKey, family, domain, category, mode, mixed, reviewQuestionId, reviewVersion, validMode, validReview, validSearch, runNumber])
  const question = state.kind === 'ready' ? state.questions[index] : undefined
  const finish = index >= (state.kind === 'ready' ? state.questions.length : 0)
  useFunnelStep('spi_sample_completed', finish && answers.length > 0 && state.kind === 'ready' && state.source.freeSample)
  useEffect(() => {
    if (checkpointAdvanceFocusRef.current && checkpointIndex !== null) {
      checkpointAdvanceFocusRef.current = false
      checkpointHeadingRef.current?.focus()
    } else if (feedback && checkpointFeedback === null) feedbackHeadingRef.current?.focus()
    else if (checkpointIndex !== null) checkpointHeadingRef.current?.focus()
    else if (feedback) feedbackHeadingRef.current?.focus()
    else if (question && index === 0 && runNumber === 0 && sampleNoticeRef.current) focusFromTop(sampleNoticeRef.current)
    else if (question && questionHeadingRef.current) focusFromTop(questionHeadingRef.current)
    else if (finish) completionHeadingRef.current?.focus()
  }, [feedback, checkpointFeedback, checkpointIndex, question, question?.id, finish, index, runNumber])
  useDocumentTitle(
    family && validSearch && validMode && (mixed || (domain && category))
      ? mixed
        ? titleFor(ui.webMixedTitle, labelForFamily(family.testFamily))
        : titleFor(labelForCategory(family.testFamily, domain!.domain, category!), (domain!.domain === 'verbal' ? ui.webVerbal : ui.webNonverbal), labelForFamily(family.testFamily))
      : ui.pageNotFound,
  )
  if (!mixed && catalog && family && domain && category && !searchParams.has('mode') && !hasReviewParams) {
    const defaultMode = category.modes.includes('untimed-learning') ? 'untimed-learning' : category.modes[0]
    return <Navigate replace to={{ search: `?mode=${defaultMode}`, hash: location.hash }} />
  }
  if (!catalog || !family || (!mixed && (!domain || !category)) || !validSearch || !validMode) return <CatalogUnavailable />

  const viewState = !authLoading && !user && !(state.kind === 'ready' && state.source.freeSample && state.selectionKey === selectionKey)
    ? state.kind === 'signed-out' ? state : { kind: 'signed-out' as const }
    : state.kind === 'ready' && state.selectionKey !== selectionKey
      ? { kind: 'loading' as const }
      : state
  const persistAttempt = async (attempt: PracticeAttemptInput, answerIndex: number) => {
    const generation = ++persistenceGenerationRef.current
    const operationSelectionKey = selectionKey
    const operationUserId = userId
    if (!operationUserId) {
      // Only the public sample runs signed out; its answers stay on this page.
      const status: RunnerPersistence = state.kind === 'ready' && state.source.freeSample ? 'not-saved-sample' : 'failed'
      setPersistence(status)
      setRetryAvailable(false)
      updateAnswers((current) => current.map((answer, index) => index === answerIndex ? { ...answer, persistence: status } : answer))
      return
    }
    lastAttemptRef.current = attempt
    lastAttemptAnswerIndexRef.current = answerIndex
    lastAttemptUserIdRef.current = operationUserId
    lastAttemptScopeKeyRef.current = selectionScopeKey
    lastAttemptPersistenceRef.current = 'pending'
    if (state.kind === 'ready' && state.questions[answerIndex]?.id === attempt.questionId && state.questions[answerIndex]?.version === attempt.questionVersion) {
      const retryQuestion = state.questions[answerIndex]!
      const checkpoints = resolveQuestionCheckpoints(state.payload, retryQuestion) ?? []
      retryContextRef.current = {
        scopeKey: selectionScopeKey,
        answerIndex,
        questionPrefix: state.questions.slice(0, answerIndex + 1).map(({ id, version }) => ({ id, version })),
        checkpointIdentities: checkpoints.map(({ id, version }) => ({ id, version })),
        answers: answersRef.current.map((answer) => ({ ...answer })),
      }
    }
    setRetryAvailable(true)
    setPersistence('pending')
    const result = await submitPracticeAttempt(attempt, getAccessToken, operationUserId)
    if (generation !== persistenceGenerationRef.current || operationSelectionKey !== selectionKey || operationUserId !== userId) return
    const status: RunnerPersistence = result.kind === 'ok' ? 'saved' : result.kind === 'invalid-response-time' ? 'invalid-response-time' : result.kind === 'stale' ? 'stale' : result.kind === 'invalid' ? 'invalid' : result.kind === 'signed-out' ? 'signed-out' : result.kind === 'forbidden' ? 'forbidden' : result.kind === 'missing' ? 'missing' : 'failed'
    lastAttemptPersistenceRef.current = status
    if (status !== 'failed' && status !== 'signed-out' && status !== 'forbidden') {
      lastAttemptRef.current = null
      lastAttemptAnswerIndexRef.current = null
      lastAttemptUserIdRef.current = null
      lastAttemptScopeKeyRef.current = null
      lastAttemptPersistenceRef.current = null
      retryContextRef.current = null
      setRetryAvailable(false)
    } else {
      setRetryAvailable(true)
    }
    setPersistence(status)
    updateAnswers((current) => current.map((answer, index) => index === answerIndex ? { ...answer, persistence: status } : answer))
  }
  const retryPersist = () => {
    if (lastAttemptRef.current && lastAttemptAnswerIndexRef.current !== null && lastAttemptUserIdRef.current === userId && lastAttemptScopeKeyRef.current === selectionScopeKey) {
      void persistAttempt(lastAttemptRef.current, lastAttemptAnswerIndexRef.current)
      // The retry button unmounts while saving; its status takes the focus.
      saveStatusRef.current?.focus()
    }
  }
  const attemptId = () => globalThis.crypto.randomUUID()
  // A signed-in sample review never checked membership, so its destination may be the member bank.
  const nextIsFreeSample = viewState.kind === 'ready' && viewState.source.freeSample && (!userId || reviewQuestionId === null)
  // A mixed set has no single "next unit"; learners return to the family page.
  const nextSample = mixed ? undefined : nextIsFreeSample
    ? nextFreeSampleUnit(family, domain!.domain, category!.category)
    : nextPracticeUnit(family, domain!.domain, category!.category)
  const nextSampleLink = nextSample ? {
    free: nextIsFreeSample,
    href: runnerEntryHref(family.testFamily, nextSample.domain, nextSample.category.category, 'untimed-learning'),
    label: labelForCategory(family.testFamily, nextSample.domain, nextSample.category),
  } : undefined
  const categoryLabel = mixed ? ui.webMixedTitle : labelForCategory(family.testFamily, domain!.domain, category!)
  const domainLabel = mixed ? undefined : domain!.domain === 'verbal' ? ui.webVerbal : ui.webNonverbal
  const exitHref = mixed ? `/practice/web-test/${family.testFamily}` : `/practice/web-test/${family.testFamily}/${domain!.domain}`
  return (
      <section className="page web-test-hub" lang={getActiveLocale()} aria-labelledby="web-test-runner-entry-title">
      {viewState.kind === 'ready' && !finish && <RunnerFocusBar
        exitHref={exitHref}
        context={[labelForFamily(family.testFamily), domainLabel, categoryLabel].filter(Boolean).join(' · ')}
        position={index + 1}
        total={viewState.questions.length}
      />}
      <div className="web-test-hub__intro">
        <p className="product-mode-page__eyebrow" lang={getActiveLocale()}>{ui.practicePrefix} {labelForFamily(family.testFamily)} · {domainLabel ?? ui.webMixedTitle}</p>
        <h1 className="page__title" id="web-test-runner-entry-title">{categoryLabel}</h1>
        <p className="page__lead">{mixed ? ui.webMixedLead(MIXED_SET_SIZE) : `${mode === 'untimed-learning' ? ui.webUntimed : ui.webTimed} · ${category!.releasedCount} ${ui.webPublishedCountSuffix}`}</p>
      </div>
      {viewState.kind === 'ready' && !finish && <WebTestStopwatch
        key={`${selectionKey}|${runNumber}`}
        enabled={stopwatchEnabled}
        onEnabledChange={(next) => { setStopwatchEnabled(next); writeStopwatchEnabled(next) }}
        questionKey={`${index}|${question?.id ?? ''}`}
        handleRef={stopwatchHandleRef}
      />}
      {viewState.kind === 'ready' && viewState.source.freeSample && !finish && <FreeSampleNotice noticeRef={sampleNoticeRef} signedIn={Boolean(user)} count={viewState.questions.length} mixed={mixed} />}
      <RunnerStateView saveStatusRef={saveStatusRef} isLastQuestion={viewState.kind === 'ready' && index + 1 >= viewState.questions.length} onSignedIn={() => { if (userId) setRunNumber((current) => current + 1) }} signedIn={Boolean(user)} stopwatchAnswer={stopwatchAnswer} nextSampleLink={nextSampleLink} onRestart={() => setRunNumber((current) => current + 1)} questionHeadingRef={questionHeadingRef} feedbackHeadingRef={feedbackHeadingRef} completionHeadingRef={completionHeadingRef} checkpointHeadingRef={checkpointHeadingRef} categoryLabel={categoryLabel} categoryLabelFor={mixed ? (answerCategory) => labelForAnswerCategory(family.testFamily, answerCategory) : undefined} state={viewState} finish={finish} question={question} response={response} answers={answers} feedback={feedback} checkpointIndex={checkpointIndex} checkpointResponse={checkpointResponse} checkpointFeedback={checkpointFeedback} persistence={persistence} canRetryPersist={retryAvailable} lastCorrect={lastCorrect} lastExplanation={lastExplanation} setResponse={setResponse} setCheckpointResponse={setCheckpointResponse} onRetryPersist={retryPersist} onSubmit={() => {
        if (!question || state.kind !== 'ready' || response === '') return
        if (state.source.freeSample) trackFunnelStep('spi_sample_started')
        const correct = scoreQuestion(question, response)
        const primaryElapsedMs = Date.now() - startedAt.current
        primaryElapsedMsRef.current = primaryElapsedMs
        // Freeze the stopwatch's own question time; a timer enabled only after
        // submission must not retroactively report one.
        setStopwatchAnswer(stopwatchEnabled && stopwatchHandleRef.current
          ? { questionId: question.id, elapsedMs: stopwatchHandleRef.current.questionElapsedMs() }
          : null)
        setLastCorrect(correct)
        setLastExplanation(question.coreExplanation.concise)
        setFeedback({ question, correct })
        const checkpoints = state.kind === 'ready' ? resolveQuestionCheckpoints(state.payload, question) ?? [] : []
        setCheckpointIndex(checkpoints.length > 0 ? 0 : null)
        setCheckpointResponse(checkpoints.length > 0 ? initialResponse(checkpoints[0]!.answer) : '')
        setCheckpointFeedback(null)
        checkpointResponsesRef.current = []
        setPersistence('idle')
        updateAnswers((current) => [...current, { questionId: question.id, questionVersion: question.version, correct, category: question.category, checkpointMeasured: 0, checkpointMisses: 0, elapsedMs: primaryElapsedMs, persistence: 'pending' }])
        if (checkpoints.length === 0) void persistAttempt({ contentId: state.source.contentId, revision: state.source.revision, questionId: question.id, questionVersion: question.version, answer: response, responseTimeMs: primaryElapsedMs, clientIdempotencyKey: attemptId() }, answers.length)
      }} onCheckpointSubmit={() => {
        if (state.kind !== 'ready' || !question || checkpointIndex === null || checkpointFeedback !== null) return
        const checkpoint = resolveQuestionCheckpoints(state.payload, question)?.[checkpointIndex]
        if (!checkpoint || checkpointResponse === '') return
        const correct = scoreAnswer(checkpoint.answer, checkpointResponse)
        checkpointResponsesRef.current = [...(checkpointResponsesRef.current ?? []), { checkpointId: checkpoint.id, checkpointVersion: checkpoint.version, response: checkpointResponse }]
        setCheckpointFeedback(correct)
        updateAnswers((current) => current.map((answer, position) => position === current.length - 1 ? { ...answer, checkpointMeasured: answer.checkpointMeasured + 1, checkpointMisses: answer.checkpointMisses + (correct ? 0 : 1) } : answer))
        const checkpoints = resolveQuestionCheckpoints(state.payload, question) ?? []
        if (checkpointIndex + 1 >= checkpoints.length) void persistAttempt({ contentId: state.source.contentId, revision: state.source.revision, questionId: question.id, questionVersion: question.version, answer: response, responseTimeMs: primaryElapsedMsRef.current ?? 0, clientIdempotencyKey: attemptId(), checkpointResponses: checkpointResponsesRef.current }, answers.length - 1)
      }} onCheckpointNext={() => {
        if (state.kind !== 'ready' || !question || checkpointIndex === null) return
        const checkpoints = resolveQuestionCheckpoints(state.payload, question) ?? []
        if (checkpointIndex + 1 >= checkpoints.length && !SETTLED_PERSISTENCE.has(persistence)) return
        if (checkpointIndex + 1 < checkpoints.length) {
          checkpointAdvanceFocusRef.current = true
          setCheckpointIndex(checkpointIndex + 1)
          setCheckpointResponse(initialResponse(checkpoints[checkpointIndex + 1]!.answer))
          setCheckpointFeedback(null)
          setPersistence('idle')
        } else {
          persistenceGenerationRef.current += 1
          lastAttemptRef.current = null
          lastAttemptAnswerIndexRef.current = null
          lastAttemptUserIdRef.current = null
          lastAttemptScopeKeyRef.current = null
          lastAttemptPersistenceRef.current = null
          setRetryAvailable(false)
          const nextQuestion = state.questions[index + 1]
          setIndex((current) => current + 1)
          setResponse(nextQuestion?.answer.input.kind === 'ordering' ? nextQuestion.answer.input.choices.map((choice) => choice.id) : '')
          setFeedback(null)
          setCheckpointIndex(null)
          setCheckpointResponse('')
          setCheckpointFeedback(null)
          checkpointResponsesRef.current = []
          setPersistence('idle')
          setLastCorrect(null)
          setLastExplanation(null)
          startedAt.current = Date.now()
        }
      }} onNext={() => {
        if (!SETTLED_PERSISTENCE.has(persistence)) return
        persistenceGenerationRef.current += 1
        lastAttemptRef.current = null
        lastAttemptAnswerIndexRef.current = null
        lastAttemptUserIdRef.current = null
        lastAttemptScopeKeyRef.current = null
        lastAttemptPersistenceRef.current = null
        setRetryAvailable(false)
        const nextQuestion = state.kind === 'ready' ? state.questions[index + 1] : undefined
        setIndex((current) => current + 1)
        setResponse(nextQuestion?.answer.input.kind === 'ordering' ? nextQuestion.answer.input.choices.map((choice) => choice.id) : '')
        setFeedback(null)
        setCheckpointIndex(null)
        setCheckpointResponse('')
          setCheckpointFeedback(null)
          setPersistence('idle')
          primaryElapsedMsRef.current = null
        setLastCorrect(null)
        setLastExplanation(null)
        startedAt.current = Date.now()
      }} />
      <Link className="page__action btn btn--secondary" to={exitHref}>{mixed ? ui.webBackToDomains : ui.webBackToCategories}</Link>
    </section>
  )
}

type RunnerState = { kind: 'signed-out'; heldAnswer?: boolean } | { kind: 'idle' | 'loading' | 'forbidden' | 'unavailable' | 'missing' | 'stale-review' } | { kind: 'ready'; payload: import('../content-delivery/privatePracticeQuestionBank').PracticeRuntimePayload; questions: RuntimeQuestion[]; selectionKey: string; source: RunnerSource }
type RunnerSource = { contentId: string; revision: string; freeSample: boolean }

/** Replaces the site chrome while a question is open (docs/design-system.md §5.4). */
function RunnerFocusBar({ exitHref, context, position, total }: { exitHref: string; context: string; position: number; total: number }) {
  const ui = useStrings().learningUi
  return (
    <div className="web-test-focusbar">
      <div className="web-test-focusbar__inner">
        <Link className="web-test-focusbar__exit" to={exitHref} aria-label={ui.webExitPractice}>
          <span aria-hidden="true">×</span>{ui.webExit}
        </Link>
        <p className="web-test-focusbar__context">{context}</p>
        <p className="web-test-focusbar__position" id="web-test-position">{ui.webQuestionPosition(position, total)}</p>
      </div>
      <div className="web-test-focusbar__progress" role="progressbar" aria-label={ui.webProgressLabel} aria-valuemin={0} aria-valuemax={total} aria-valuenow={position}>
        <span style={{ inlineSize: `${(position / total) * 100}%` }} />
      </div>
    </div>
  )
}

function RunnerStateView({ saveStatusRef, isLastQuestion, onSignedIn, signedIn, stopwatchAnswer, nextSampleLink, onRestart, questionHeadingRef, feedbackHeadingRef, completionHeadingRef, checkpointHeadingRef, categoryLabel, categoryLabelFor, state, finish, question, response, answers, feedback, checkpointIndex, checkpointResponse, checkpointFeedback, persistence, canRetryPersist, lastCorrect, lastExplanation, setResponse, setCheckpointResponse, onRetryPersist, onSubmit, onCheckpointSubmit, onCheckpointNext, onNext }: { saveStatusRef: RefObject<HTMLDivElement | null>; isLastQuestion: boolean; onSignedIn: () => void; signedIn: boolean; stopwatchAnswer: { questionId: string; elapsedMs: number } | null; nextSampleLink?: { free: boolean; href: string; label: string }; onRestart: () => void; questionHeadingRef: RefObject<HTMLHeadingElement | null>; feedbackHeadingRef: RefObject<HTMLHeadingElement | null>; completionHeadingRef: RefObject<HTMLHeadingElement | null>; checkpointHeadingRef: RefObject<HTMLHeadingElement | null>; categoryLabel: string; categoryLabelFor?: (category: string) => string; state: RunnerState; finish: boolean; question?: RuntimeQuestion; response: RunnerResponse; answers: RunnerAnswer[]; feedback: { question: RuntimeQuestion; correct: boolean } | null; checkpointIndex: number | null; checkpointResponse: RunnerResponse; checkpointFeedback: boolean | null; persistence: 'idle' | RunnerPersistence; canRetryPersist: boolean; lastCorrect: boolean | null; lastExplanation: string | null; setResponse: (value: RunnerResponse) => void; setCheckpointResponse: (value: RunnerResponse) => void; onRetryPersist: () => void; onSubmit: () => void; onCheckpointSubmit: () => void; onCheckpointNext: () => void; onNext: () => void }) {
  const ui = useStrings().learningUi

  if (state.kind === 'signed-out') return <section className="web-test-hub__runner-handoff"><h2>{ui.webSignInTitle}</h2><p>{state.heldAnswer ? ui.webSignInHeldAnswer : ui.webSignInBody}</p><AuthPanel onAuthenticated={onSignedIn} /></section>
  if (state.kind === 'forbidden') return <section className="web-test-hub__runner-handoff"><h2>{ui.webMembershipTitle}</h2><p>{ui.webMembershipBody}</p></section>
  if (state.kind === 'stale-review') return <section className="web-test-hub__runner-handoff"><h2>{ui.webStaleReviewTitle}</h2><p>{ui.webStaleReviewBody}</p></section>
  if (state.kind === 'missing' || state.kind === 'unavailable') return <section className="web-test-hub__runner-handoff"><h2>{ui.webUnavailableTitle}</h2><p>{ui.webUnavailableBody}</p></section>
  if (state.kind === 'idle' || state.kind === 'loading') return <section className="web-test-hub__runner-handoff"><h2>{ui.webLoadingTitle}</h2><p>{ui.webLoadingBody}</p></section>
  if (finish) {
    const categoryResults = Array.from(new Set(answers.map((answer) => answer.category))).map((category) => {
      const categoryAnswers = answers.filter((answer) => answer.category === category)
      return `${categoryLabelFor ? categoryLabelFor(category) : categoryLabel}：${categoryAnswers.filter((answer) => answer.correct).length}／${categoryAnswers.length}`
    })
    const correctCount = answers.filter((answer) => answer.correct).length
    const measured = answers.reduce((total, answer) => total + answer.checkpointMeasured, 0)
    const misses = answers.reduce((total, answer) => total + answer.checkpointMisses, 0)
    const invalidCount = answers.filter((answer) => answer.persistence === 'invalid-response-time').length
    const completionPersistence = answers.length > 0 && answers.every((answer) => answer.persistence === 'not-saved-sample')
      ? ui.webSampleNotSaved
      : invalidCount > 0
      ? ui.webPartiallySaved
      : answers.length > 0 && answers.every((answer) => answer.persistence === 'saved')
        ? ui.webSaved
        : ui.webNotFullySaved
    return (
      <section className="web-test-hub__runner-handoff">
        <h2 ref={completionHeadingRef} tabIndex={-1}>{ui.webFinished}</h2>
        <p>{ui.webCompletionSummary(correctCount, answers.length)} · {completionPersistence}</p>
        {categoryResults.map((result) => <p key={result}>{result}</p>)}
        <p>{ui.webElapsed(Math.round(answers.reduce((total, answer) => total + answer.elapsedMs, 0) / 1000))}</p>
        <p>{measured > 0 ? ui.webCheckpointMisses(misses, measured) : ui.webNoCheckpoints}</p>
        <div className="cta-row">
          <button className="btn btn--secondary" type="button" onClick={onRestart}>{ui.webRestartUnit}</button>
          {nextSampleLink && <Link to={nextSampleLink.href}>{nextSampleLink.free
            ? ui.webNextFreeSample(nextSampleLink.label)
            : ui.webNextUnit(nextSampleLink.label)}</Link>}
        </div>
        {!signedIn && <><p>{ui.webCompletionSignInBody}</p><SignInDetails label={ui.webSampleSignInToSave} /></>}
        {signedIn && answers.some((answer) => answer.persistence === 'saved') &&
          <Link to="/my-learning">{ui.webCompletionReview}</Link>}
      </section>
    )
  }
  if (state.kind !== 'ready' || !question) return null
  const answer = question.answer
  // V1 uses the Japanese core explanation; native-language support stays dormant.
  const overlay = getActiveLocale() === 'ja' ? undefined : supportOverlay(state.payload, question)
  const checkpoints = resolveQuestionCheckpoints(state.payload, question) ?? []
  const answered = feedback?.question.id === question.id
  const retryButton = <button className="btn btn--secondary" type="button" onClick={onRetryPersist}>{ui.webRetrySave}</button>
  const reloadButton = <button className="btn btn--secondary" type="button" onClick={reloadCurrentDocument}>{ui.webReloadQuestion}</button>
  const saveStatus = persistence === 'pending' ? <p role="status">{ui.webSaving}</p>
    : persistence === 'saved' ? <p role="status" className="notice notice--success">{ui.webSaved}</p>
      : persistence === 'not-saved-sample' ? <p role="status">{ui.webSampleNotSaved}</p>
        : persistence === 'failed' ? canRetryPersist && <p role="alert" className="web-test-hub__notice-action notice notice--warning"><span>{ui.webSaveUncertain}</span>{retryButton}</p>
          : persistence === 'signed-out' ? canRetryPersist && <>
            <p role="alert" className="web-test-hub__notice-action notice notice--error"><span>{ui.webSessionExpired}</span>{retryButton}</p>
            <SignInDetails label={ui.webSignInAndSave} onAuthenticated={() => saveStatusRef.current?.focus()} />
          </>
            : persistence === 'forbidden' ? canRetryPersist && <p role="alert" className="web-test-hub__notice-action notice notice--error"><span>{ui.webSaveMembershipUnavailable}</span>{retryButton}</p>
              : persistence === 'missing' ? <p role="alert" className="web-test-hub__notice-action notice notice--error"><span>{ui.webMissingQuestion}</span>{reloadButton}</p>
                : persistence === 'stale' ? <p role="alert" className="web-test-hub__notice-action notice notice--error"><span>{ui.webUpdatedQuestion}</span>{reloadButton}</p>
                  : persistence === 'invalid' ? <p role="alert" className="notice notice--error">{ui.webInvalidResponse}</p>
                    : persistence === 'invalid-response-time' ? <p role="alert" className="notice notice--error">{ui.webInvalidTime}</p>
                      : <p>{!signedIn ? ui.webSampleNotSaved : checkpoints.length > 0 ? ui.webSaveAfterCheckpoints : ui.webSaveAfterAnswer}</p>
  /** The one next step, always beside the save status (§5.4, §7.3 D). */
  const actionBar = (action: ReactNode) => <div className="web-test-hub__actionbar">
    <div className="web-test-hub__save-status" ref={saveStatusRef} tabIndex={-1}>{saveStatus}</div>
    {action}
  </div>
  const nextQuestionLabel = isLastQuestion ? ui.webSeeResults : ui.webNextQuestion
  if (answered) {
    const checkpoint = checkpointIndex === null ? undefined : checkpoints[checkpointIndex]
    return <section className="web-test-hub__runner" aria-live="polite"><p role="status">{feedback.correct ? ui.answerCorrect : ui.answerIncorrect}</p><h2 ref={feedbackHeadingRef} tabIndex={-1}>{ui.webAnswerExplanation}</h2><h3 className="web-test-hub__prompt" lang="ja">{question.promptJa}</h3>{question.promptRepresentation && <RepresentationView representation={question.promptRepresentation} label={ui.webQuestionRepresentation} />}<p>{ui.webCorrectAnswerLabel}<span lang="ja">{answerLabel(answer)}</span></p>{stopwatchAnswer?.questionId === question.id && <p>{ui.webStopwatchAnswerTime(formatStopwatch(stopwatchAnswer.elapsedMs))}</p>}<div className="web-test-hub__explanation-layer">
      <h3 className="web-test-hub__explanation-label">{ui.webWhatIsAskedLabel}</h3>
      <p lang="ja">{question.coreExplanation.whatIsAskedJa}</p>
    </div>
    {question.coreExplanation.representation && <div className="web-test-hub__explanation-layer">
      <h3 className="web-test-hub__explanation-label" id={`web-test-solution-${question.id}`}>{ui.webSolutionLabel}</h3>
      <RepresentationView representation={question.coreExplanation.representation} label={ui.webAnswerRepresentation} labelledBy={`web-test-solution-${question.id}`} />
    </div>}
    <div className="web-test-hub__explanation-layer">
      <h3 className="web-test-hub__explanation-label">{ui.webExplanationLabel}</h3>
      <p lang="ja">{question.coreExplanation.concise}</p>
    </div>{overlay?.concise && <p lang="zh-TW">{overlay.concise}</p>}{overlay?.whatIsAsked && <p lang="zh-TW">{overlay.whatIsAsked}</p>}{overlay?.representationExplanation && <p lang="zh-TW">{overlay.representationExplanation}</p>}{overlay?.commonMisread && <p lang="zh-TW">{overlay.commonMisread}</p>}{overlay?.keyTerms?.map((term) => <p key={term.termId} lang="zh-TW"><span lang="ja">{term.surface}</span>：{term.meaning}{term.note && `（${term.note}）`}</p>)}
    {checkpoint && <section aria-labelledby="checkpoint-title"><h3 id="checkpoint-title" ref={checkpointHeadingRef} tabIndex={-1}>{ui.webCheckpointLabel}{checkpointIndex! + 1}</h3><p lang="ja">{checkpoint.promptJa}</p>{checkpointFeedback !== null ? <p role="status">{checkpointFeedback ? ui.webCheckpointCorrect : ui.webCheckpointIncorrect}</p> : renderInput(checkpoint.answer, checkpointResponse, setCheckpointResponse, ui)}</section>}
    {actionBar(!checkpoint
      ? <button className="btn btn--primary" type="button" disabled={!SETTLED_PERSISTENCE.has(persistence)} onClick={onNext}>{nextQuestionLabel}</button>
      : checkpointFeedback === null
        ? <button className="btn btn--primary" type="button" disabled={checkpointResponse === '' || (Array.isArray(checkpointResponse) && checkpointResponse.length === 0)} onClick={onCheckpointSubmit}>{ui.webSubmitCheckpoint}</button>
        : checkpointIndex! + 1 < checkpoints.length
          ? <button className="btn btn--primary" type="button" onClick={onCheckpointNext}>{ui.webNextCheckpoint}</button>
          : <button className="btn btn--primary" type="button" disabled={!SETTLED_PERSISTENCE.has(persistence)} onClick={onCheckpointNext}>{nextQuestionLabel}</button>)}
    </section>
  }
  return <section className="web-test-hub__runner" aria-live="polite">{lastCorrect !== null && <p role="status">{lastCorrect ? ui.answerCorrect : ui.answerIncorrect}{lastExplanation && <>：<span lang="ja">{lastExplanation}</span></>}</p>}<h2 className="web-test-hub__prompt" ref={questionHeadingRef} tabIndex={-1} lang="ja" aria-describedby="web-test-position">{question.promptJa}</h2>
    {question.promptRepresentation && <RepresentationView representation={question.promptRepresentation} label={ui.webQuestionRepresentation} />}
    {renderInput(answer, response, setResponse, ui)}
    {actionBar(<button className="btn btn--primary" type="button" disabled={response === '' || (Array.isArray(response) && response.length === 0)} onClick={onSubmit}>{ui.webSubmitAnswer}</button>)}
  </section>
}

function FreeSampleNotice({ noticeRef, signedIn, count, mixed = false }: { noticeRef: RefObject<HTMLElement | null>; signedIn: boolean; count: number; mixed?: boolean }) {
  const ui = useStrings().learningUi
  return (
    <section
      ref={noticeRef}
      className="web-test-hub__sample-notice"
      aria-labelledby="web-test-sample-title"
      tabIndex={-1}
      onFocus={({ currentTarget, target, relatedTarget }) => {
        if (target !== currentTarget && !currentTarget.contains(relatedTarget)) {
          currentTarget.scrollIntoView({ block: 'start', behavior: 'instant' })
          // Enlarged text can make the notice taller than the screen.
          target.scrollIntoView({ block: 'nearest', behavior: 'instant' })
        }
      }}
    >
      <h2 id="web-test-sample-title">{ui.webSampleTitle}</h2>
      <p>{signedIn ? ui.webSampleSignedInBody(count, mixed) : ui.webSampleSignedOutBody(count, mixed)}</p>
      {signedIn
        ? <Link className="page__action btn btn--secondary" to="/my-learning">{ui.webSampleOpenMyLearning}</Link>
        : <SignInDetails label={ui.webSampleSignInToSave} note={<>{ui.webSampleSignInBenefit}<br />{ui.webSampleSignInRestarts}</>} />}
    </section>
  )
}

function SignInDetails({ label, note, onAuthenticated }: { label: string; note?: ReactNode; onAuthenticated?: () => void }) {
  const detailsRef = useRef<HTMLDetailsElement>(null)
  return <details
    ref={detailsRef}
    className="web-test-hub__sample-auth"
    onToggle={({ currentTarget }) => { if (currentTarget.open) currentTarget.scrollIntoView({ block: 'nearest', behavior: 'instant' }) }}
  >
    <summary>{label}</summary>
    {note && <p>{note}</p>}
    <AuthPanel onAuthenticated={() => {
      if (detailsRef.current) detailsRef.current.open = false
      onAuthenticated?.()
    }} />
  </details>
}

function RepresentationView({ representation, label, labelledBy }: { representation: PracticeRepresentation; label: string; labelledBy?: string }) {
  const ui = useStrings().learningUi
  // Inside a labelled explanation layer the heading already names the figure, so the generic caption is dropped.
  const figureLabel = labelledBy ? { 'aria-labelledby': labelledBy } : { 'aria-label': label }
  const caption = labelledBy ? null : <figcaption>{label}</figcaption>

  if (representation.kind === 'equation') return <figure {...figureLabel}>{caption}<pre lang="ja">{representation.expression}</pre></figure>
  if (representation.kind === 'table' || representation.kind === 'logic-grid') {
    const columns = representation.columns.map((column) => <th lang="ja" key={column} scope="col">{column}</th>)
    return (
      <figure {...figureLabel}>
        {caption}
        <div className="web-test-hub__representation-scroll" role="region" aria-label={label} tabIndex={0}>
          <table>
            <thead>
              <tr>{representation.kind === 'logic-grid' && <th scope="col">{ui.webGridRow}</th>}{columns}</tr>
            </thead>
            <tbody>
              {representation.kind === 'table'
                ? representation.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>{row.map((cell, cellIndex) => <td lang="ja" key={cellIndex}>{cell}</td>)}</tr>
                ))
                : representation.rows.map((row) => (
                  <tr key={row}>
                    <th scope="row" lang="ja">{row}</th>
                    {representation.columns.map((column) => {
                      const value = representation.cells.find((cell) => cell.row === row && cell.column === column)?.value ?? 'unknown'
                      return <td key={column}>{({ yes: ui.webYes, no: ui.webNo, unknown: ui.webUnknown })[value]}</td>
                    })}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </figure>
    )
  }
  if (representation.kind === 'diagram') { const labels = new Map(representation.nodes.map((node) => [node.id, node.label])); return <figure {...figureLabel}><figcaption lang="ja">{representation.altText}</figcaption><ul>{representation.nodes.map((node) => <li lang="ja" key={node.id}>{node.label}</li>)}</ul>{representation.edges.map((edge, index) => <p lang="ja" key={`${edge.from}-${edge.to}-${index}`}>{labels.get(edge.from) ?? edge.from} → {labels.get(edge.to) ?? edge.to}{edge.label ? `：${edge.label}` : ''}</p>)}</figure> }
  if (representation.kind === 'elimination') return <figure {...figureLabel}>{caption}<ul>{representation.candidates.map((candidate) => <li lang="ja" key={candidate}>{candidate}</li>)}</ul><ol>{representation.steps.map((step) => <li lang="ja" key={step}>{step}</li>)}</ol></figure>
  return <figure {...figureLabel}><figcaption lang="ja">{representation.label}</figcaption><p lang="ja">{representation.content}</p></figure>
}

function answerLabel(answer: RuntimeQuestion['answer']): string {
  if (answer.input.kind === 'single-choice') {
    const expected = answer.expectedAnswer as { kind: 'single-choice'; choiceId: string }
    return answer.input.choices.find((choice) => choice.id === expected.choiceId)?.textJa ?? expected.choiceId
  }
  if (answer.input.kind === 'multi-select' || answer.input.kind === 'ordering') {
    const expected = answer.expectedAnswer as { kind: 'multi-select' | 'ordering'; choiceIds: string[] }
    const input = answer.input as { choices: Array<{ id: string; textJa: string }> }
    return expected.choiceIds.map((id) => input.choices.find((choice) => choice.id === id)?.textJa ?? id).join('、')
  }
  if (answer.input.kind === 'number' && answer.expectedAnswer.kind === 'number') return String(answer.expectedAnswer.value)
  if (answer.expectedAnswer.kind === 'short-text') return answer.expectedAnswer.value
  return ''
}

function initialResponse(answer: PracticeAnswer): RunnerResponse {
  if (answer.input.kind === 'ordering') return answer.input.choices.map((choice) => choice.id)
  if (answer.input.kind === 'multi-select') return []
  return ''
}

function renderInput(answer: RuntimeQuestion['answer'], response: RunnerResponse, setResponse: (value: RunnerResponse) => void, ui: LearningUiStrings) {
  if (answer.input.kind === 'short-text') return <label className="field">{ui.webTextAnswer}<input className="field__control" type="text" value={typeof response === 'string' ? response : ''} onChange={(event) => setResponse(event.currentTarget.value)} /></label>
  if (answer.input.kind === 'number') return <label className="field">{ui.webNumberAnswer}<input className="field__control" type="number" value={typeof response === 'number' ? response : ''} onChange={(event) => setResponse(event.currentTarget.value === '' ? '' : Number(event.currentTarget.value))} /></label>
  if (answer.input.kind === 'ordering') {
    const input = answer.input as Extract<RuntimeQuestion['answer'], { input: { kind: 'ordering' } }>['input']
    const ordered = Array.isArray(response) ? response : input.choices.map((choice) => choice.id)
    return <fieldset><legend>{ui.webOrderAnswer}</legend><ol>{ordered.map((choiceId, position) => { const choice = input.choices.find((entry) => entry.id === choiceId)!; return <li key={choice.id}><span lang="ja">{choice.textJa}</span>{choice.representation && <RepresentationView representation={choice.representation} label={ui.webChoiceRepresentation(choice.textJa)} />}<button className="btn btn--secondary" type="button" aria-label={ui.webMoveUpLabel(choice.textJa)} aria-disabled={position === 0} onClick={() => position > 0 && setResponse(ordered.map((id, i) => i === position - 1 ? ordered[position]! : i === position ? ordered[position - 1]! : id))}>{ui.webMoveUp}</button><button className="btn btn--secondary" type="button" aria-label={ui.webMoveDownLabel(choice.textJa)} aria-disabled={position === ordered.length - 1} onClick={() => position < ordered.length - 1 && setResponse(ordered.map((id, i) => i === position ? ordered[position + 1]! : i === position + 1 ? ordered[position]! : id))}>{ui.webMoveDown}</button></li> })}</ol></fieldset>
  }
  if (answer.input.kind === 'single-choice' || answer.input.kind === 'multi-select') return <fieldset><legend>{ui.webChooseAnswer}</legend>{answer.input.choices.map((choice, index) => <ChoiceRow key={choice.id} type={answer.input.kind === 'multi-select' ? 'checkbox' : 'radio'} index={index} name="practice-answer" value={choice.id} checked={Array.isArray(response) ? response.includes(choice.id) : response === choice.id} onChange={() => setResponse(answer.input.kind === 'multi-select' ? (Array.isArray(response) ? response.includes(choice.id) ? response.filter((id) => id !== choice.id) : [...response, choice.id] : [choice.id]) : choice.id)}><span lang="ja">{choice.textJa}</span>{choice.representation && <RepresentationView representation={choice.representation} label={ui.webChoiceRepresentation(choice.textJa)} />}</ChoiceRow>)}</fieldset>
  return null
}

function releasedCount(source: PracticeDiscoveryFamily | PracticeDiscoveryDomain): number {
  if ('testFamily' in source) return source.domains.reduce((total, domain) => total + releasedCount(domain), 0)
  return source.categories.reduce((total, category) => total + category.releasedCount, 0)
}

function runnerEntryHref(
  family: string,
  domain: PracticeDiscoveryDomain['domain'],
  category: string,
  mode: PracticeDiscoveryMode,
): string {
  return `/practice/web-test/${family}/${domain}/${category}?mode=${encodeURIComponent(mode)}`
}
