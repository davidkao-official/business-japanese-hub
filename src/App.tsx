import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom'
import { lazy, Suspense, useMemo, type ComponentType } from 'react'
import {
  AuthProvider,
  createBrowserPlatformServices,
  type AuthClient,
} from '@business-japanese-hub/platform-auth'
import { AboutPage } from './app/AboutPage'
import { SpiExplainerPage } from './app/SpiExplainerPage'
import { HomePage } from './app/HomePage'
import { ReadLandingPage } from './app/ReadLandingPage'
import { NotFoundPage } from './app/NotFoundPage'
import { ProductModePage } from './app/ProductModePage'
import { MyLearningPage } from './app/MyLearningPage'
import { PlusPage } from './app/PlusPage'
import { LearnUnitPage } from './app/LearnUnitPage'
import { WorkplaceLearnLandingPage, WorkplaceLessonPage, WorkplaceVocabularyIndexPage, WorkplaceVocabularyPage } from './workplace-learn/pages'
import { PracticeActivityPage } from './app/PracticeActivityPage'
import {
  WebTestCategoryPage,
  WebTestFamilyPage,
  WebTestHubPage,
  WebTestMixedRunnerPage,
  WebTestRunnerEntryPage,
} from './app/WebTestHubPage'
import { PurchaseResultPage } from './app/PurchaseResultPage'
import { LegalIndexPage } from './app/legal/LegalIndexPage'
import { LegalPage } from './app/legal/LegalPage'
import { Layout } from './components/Layout'
import { useStrings } from './i18n/strings'
import { AppearanceProvider } from './lib/appearance/AppearanceContext'
import { SupabaseUserStateRepository } from './lib/persistence/supabase'
import { UserStateProvider } from './lib/persistence/UserStateContext'
import { PurchaseProvider } from './lib/purchase/PurchaseContext'
import { createCheckoutPurchaseExecutor } from './lib/purchase/executor'
import { configureEdgeFunctionsAuth } from './lib/purchase/executor'
import type { UserStateRepository } from './lib/persistence/repository'
import { LearningEvidenceProvider } from './lib/learning/LearningEvidenceContext'
import { MembershipAccessProvider } from './lib/membership/MembershipAccessContext'
import {
  HttpPlusMembershipAccessRepository,
  type PlusMembershipAccessRepository,
} from './lib/membership/access'
import type { LibraryLearningEvidenceRepository } from './lib/learning/repository'
import { SupabaseLibraryLearningEvidenceRepository } from './lib/learning/supabase'

const BookPage = lazyRoute(() => import('./app/BookPage').then(({ BookPage }) => ({ default: BookPage })))
const LibraryLinkPage = lazyRoute(() => import('./app/LibraryLinkPage').then(({ LibraryLinkPage }) => ({ default: LibraryLinkPage })))
const LibraryPage = lazyRoute(() => import('./app/LibraryPage').then(({ LibraryPage }) => ({ default: LibraryPage })))
const ReadDetailPage = lazyRoute(() => import('./app/ReadDetailPage').then(({ ReadDetailPage }) => ({ default: ReadDetailPage })))
const ReaderPage = lazyRoute(() => import('./reader/ReaderPage').then(({ ReaderPage }) => ({ default: ReaderPage })), ReaderLoadError)

function lazyRoute(load: () => Promise<{ default: ComponentType }>, errorPage = RouteLoadError) {
  return lazy(() => load().catch((error: unknown) => {
    console.error('Failed to load route module', error)
    return { default: errorPage }
  }))
}

function RouteLoadError() {
  const { app } = useStrings()
  return (
    <div className="library-state">
      <p role="alert">{app.routeLoadFailed}</p>
      <button type="button" className="btn btn--ghost" onClick={() => window.location.reload()}>
        {app.reloadPage}
      </button>
    </div>
  )
}

function ReaderLoadError() {
  return <main className="app-main"><RouteLoadError /></main>
}

function RouteLoading() {
  const strings = useStrings()
  return <p className="library-state" role="status">{strings.library.loading}</p>
}

/**
 * Platform bootstrap: one Supabase client (when the environment is configured)
 * is shared by the auth adapter and the user-state repository. Without
 * environment variables both degrade to signed-out / no-sync, so the whole app
 * renders as public (docs/accounts-and-entitlement.md §6).
 */
function createAppServices(): {
  authClient: AuthClient
  repository: UserStateRepository | null
  learningEvidenceRepository: LibraryLearningEvidenceRepository | null
  membershipAccessRepository: PlusMembershipAccessRepository | null
  getAccessToken: () => Promise<string | null>
} {
  const platform = createBrowserPlatformServices('library')
  const client = platform.client
  if (!client) {
    return {
      authClient: platform.authClient,
      repository: null,
      learningEvidenceRepository: null,
      membershipAccessRepository: null,
      getAccessToken: async () => null,
    }
  }
  // The authenticated checkout / orders-status Edge Functions need the Supabase
  // session token (Bearer). Wire it once so the executor + result page can
  // authenticate; without a session this resolves to null (no auth header).
  const getAccessToken = async () =>
    (await client.auth.getSession()).data.session?.access_token ?? null
  configureEdgeFunctionsAuth(getAccessToken)
  return {
    authClient: platform.authClient,
    repository: new SupabaseUserStateRepository(client),
    learningEvidenceRepository: new SupabaseLibraryLearningEvidenceRepository(client),
    membershipAccessRepository: new HttpPlusMembershipAccessRepository(getAccessToken),
    getAccessToken,
  }
}

/**
 * Platform-level routing. Routes are intentionally generic — no
 * book-specific route, component, or data lives here yet.
 */
export default function App() {
  const services = useMemo(() => createAppServices(), [])
  const routerBasename = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/'
  // The real #9 checkout executor, wired behind the provider-neutral purchase
  // seam. Jurisdiction is an explicit consumer self-declaration (never locale-
  // derived); the executor's fail-closed gate requires it. Without a configured
  // Edge Functions base URL it degrades to `unavailable`, so the app still
  // renders as before (#6 behavior).
  const purchaseExecutor = useMemo(() => createCheckoutPurchaseExecutor(), [])

  return (
    <AppearanceProvider>
      <AuthProvider authClient={services.authClient}>
        <MembershipAccessProvider repository={services.membershipAccessRepository}>
          <LearningEvidenceProvider repository={services.learningEvidenceRepository}>
            <UserStateProvider repository={services.repository}>
              <PurchaseProvider executor={purchaseExecutor}>
                <BrowserRouter basename={routerBasename}>
                  <Routes>
                    <Route element={<Layout />}>
                      <Route index element={<HomePage />} />
                      <Route path="about" element={<AboutPage />} />
                      <Route path="plus" element={<PlusPage />} />
                      <Route path="learn" element={<WorkplaceLearnLandingPage />} />
                      <Route path="learn/vocabulary" element={<WorkplaceVocabularyIndexPage />} />
                      <Route path="learn/vocabulary/:slug" element={<WorkplaceVocabularyPage />} />
                      <Route path="learn/workplace/:slug" element={<WorkplaceLessonPage />} />
                      <Route path="learn/:slug" element={<LearnUnitPage />} />
                      <Route path="read" element={<ReadLandingPage />} />
                      <Route path="practice" element={<ProductModePage mode="practice" />} />
                      <Route path="practice/web-test" element={<WebTestHubPage />} />
                      <Route path="practice/web-test/about-spi" element={<SpiExplainerPage />} />
                      <Route path="practice/web-test/:family" element={<WebTestFamilyPage />} />
                      <Route path="practice/web-test/:family/mixed" element={<WebTestMixedRunnerPage />} />
                      <Route path="practice/web-test/:family/:domain" element={<WebTestCategoryPage />} />
                      <Route path="practice/web-test/:family/:domain/:category" element={<WebTestRunnerEntryPage />} />
                      <Route path="practice/:slug" element={<PracticeActivityPage />} />
                      <Route path="my-learning" element={<MyLearningPage />} />
                      <Route path="experience" element={<ProductModePage mode="experience" />} />
                      <Route element={<Suspense fallback={<RouteLoading />}><Outlet /></Suspense>}>
                        <Route path="read/:slug" element={<ReadDetailPage />} />
                        <Route path="library" element={<LibraryPage />} />
                        <Route path="library-link" element={<LibraryLinkPage />} />
                        <Route path="books/:slug" element={<BookPage />} />
                      </Route>
                      <Route path="purchase/result" element={<PurchaseResultPage />} />
                      <Route path="legal" element={<LegalIndexPage />} />
                      <Route path="legal/:slug" element={<LegalPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                    {/* The reader is an immersive surface — it renders OUTSIDE the site
                        chrome (no Header/Footer) and owns the whole viewport. */}
                    <Route element={
                      <Suspense fallback={<main className="app-main"><RouteLoading /></main>}>
                        <Outlet />
                      </Suspense>
                    }>
                      <Route path="books/:slug/read" element={<ReaderPage />} />
                      <Route path="books/:slug/read/:chapterSlug" element={<ReaderPage />} />
                    </Route>
                  </Routes>
                </BrowserRouter>
              </PurchaseProvider>
            </UserStateProvider>
          </LearningEvidenceProvider>
        </MembershipAccessProvider>
      </AuthProvider>
    </AppearanceProvider>
  )
}
