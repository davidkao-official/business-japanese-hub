import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useStrings } from '../i18n/strings'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { NotFoundPage } from '../app/NotFoundPage'
import { fetchWorkplaceLearnPayload } from './client'
import { workplaceLearnCatalog } from './catalog'
import { sampleWorkplaceLearnItem, sampleWorkplaceVocabularyItem } from './sample'
import type { WorkplaceLearnCatalogEntry, WorkplaceLearnRuntimeItem } from './types'
import { WorkplaceDetail } from './detail'
import './workplace-learn.css'

type DetailLoader = typeof fetchWorkplaceLearnPayload
const defaultFreeItems: readonly WorkplaceLearnRuntimeItem[] = [sampleWorkplaceLearnItem, sampleWorkplaceVocabularyItem]

export function WorkplaceVocabularyPage({ catalogEntries = workplaceLearnCatalog, publicItems = defaultFreeItems, loadPayload = fetchWorkplaceLearnPayload }: {
  catalogEntries?: readonly WorkplaceLearnCatalogEntry[]
  publicItems?: readonly WorkplaceLearnRuntimeItem[]
  loadPayload?: DetailLoader
}) {
  const { slug = '' } = useParams()
  const strings = useStrings()
  const entry = useMemo(() => catalogEntries.find((candidate) => candidate.kind === 'vocabulary' && candidate.slug === slug), [catalogEntries, slug])
  useDocumentTitle(entry ? `${entry.title} — ${strings.workplaceLearn.vocabularyIndexTitle} — ${strings.app.name}` : `${strings.learningModes.modes.learn.title} — ${strings.app.name}`)
  if (!entry) return <NotFoundPage />
  return <WorkplaceDetail entry={entry} catalogEntries={catalogEntries} publicItems={publicItems} loadPayload={loadPayload} />
}
