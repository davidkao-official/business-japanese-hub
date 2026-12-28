import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { StrictMode } from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  applyChoice,
  createInitialState,
  validateScenario,
  type Scenario,
} from '@business-japanese-hub/career-game'
import { AuthProvider } from '@business-japanese-hub/platform-auth'
import type { AuthClient, SessionUser } from '@business-japanese-hub/platform-auth'
import type { ValidationAnalytics } from '@business-japanese-hub/validation-analytics'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import type {
  CareerGameProgressRepository,
  CareerGameProgressResponse,
} from './career-game-progress'
import { rookieSurvivalScenario } from './content/rookie-survival'
import { careerGameScenarios } from './content/scenario-registry'
import { upwardDisagreementScenario } from './content/upward-disagreement'
import { loadGameSession, saveGameSession } from './game-session'
import { libraryLinkHref } from './library-links'

function createRepository(
  overrides: Partial<CareerGameProgressRepository> = {},
): CareerGameProgressRepository {
  return {
    load: vi.fn().mockResolvedValue({ kind: 'none' }),
    start: vi.fn().mockResolvedValue({ kind: 'none' }),
    choose: vi.fn().mockResolvedValue({ kind: 'none' }),
    acknowledge: vi.fn().mockResolvedValue({ kind: 'none' }),
    reset: vi.fn().mockResolvedValue({ kind: 'none' }),
    ...overrides,
  }
}

function renderGame(
  session: SessionUser | null = null,
  progressRepository?: CareerGameProgressRepository,
  analytics?: ValidationAnalytics,
  strict = false,
  scenario: Scenario = rookieSurvivalScenario,
  availableScenarios: readonly Scenario[] = [scenario],
) {
  const authClient: AuthClient = {
    getSession: vi.fn().mockResolvedValue(session),
    signInWithPassword: vi.fn().mockResolvedValue({
      user: { id: 'shared-user', email: 'shared@example.com' },
    }),
    signUpWithPassword: vi.fn(),
    signOut: vi.fn().mockResolvedValue(undefined),
    onAuthStateChange: vi.fn(() => () => {}),
  }

  const game = (
    <AuthProvider authClient={authClient}>
      <App
        scenario={scenario}
        availableScenarios={availableScenarios}
        progressRepository={progressRepository}
        analytics={analytics}
      />
    </AuthProvider>
  )

  return {
    ...render(
      strict ? <StrictMode>{game}</StrictMode> : game,
    ),
    authClient,
  }
}

function createBranchingScenario(): Scenario {
  const decisions = rookieSurvivalScenario.scenes.filter(
    (scene) => scene.kind === 'decision',
  ).slice(0, 2)
  const [firstDecision, secondDecision] = decisions
  const terminal = rookieSurvivalScenario.scenes.find((scene) => scene.kind === 'terminal')
  if (!firstDecision || !secondDecision || !terminal || terminal.kind !== 'terminal') {
    throw new Error('expected two decisions and a terminal scene')
  }
  const firstOutcomeIds = new Set(firstDecision.choices.map((choice) => choice.outcomeId))
  const secondOutcomeIds = new Set(secondDecision.choices.map((choice) => choice.outcomeId))
  const directCompletionOutcomeId = firstDecision.choices[0]!.outcomeId

  return {
    ...rookieSurvivalScenario,
    id: 'branching-case',
    slug: 'branching-case',
    title: '分岐ケース',
    summary: '選択によって一件または二件の判断で完了する回帰テスト用ケース。',
    scenes: [firstDecision, secondDecision, terminal],
    outcomes: rookieSurvivalScenario.outcomes
      .filter((outcome) => firstOutcomeIds.has(outcome.id) || secondOutcomeIds.has(outcome.id))
      .map((outcome) => ({
        ...outcome,
        nextSceneId:
          outcome.id === directCompletionOutcomeId || secondOutcomeIds.has(outcome.id)
            ? terminal.id
            : secondDecision.id,
      })),
  }
}

const branchingScenario = createBranchingScenario()

function createTerminalStartScenario(): Scenario {
  const terminal = rookieSurvivalScenario.scenes.find((scene) => scene.kind === 'terminal')
  const outcome = rookieSurvivalScenario.outcomes[0]
  if (!terminal || terminal.kind !== 'terminal' || !outcome) {
    throw new Error('expected a terminal scene and an outcome')
  }

  return {
    ...rookieSurvivalScenario,
    id: 'terminal-start',
    slug: 'terminal-start',
    title: '開始時点で完了するケース',
    summary: '開始シーンが完了画面である有効な回帰テスト用ケース。',
    startSceneId: terminal.id,
    scenes: [terminal],
    // V1 requires a bounded outcome catalog even when the start scene is terminal.
    outcomes: [
      {
        ...outcome,
        id: 'terminal-start-placeholder-outcome',
        effects: [],
        nextSceneId: terminal.id,
      },
    ],
  }
}

const terminalStartScenario = createTerminalStartScenario()

const skipThenContinueScenario: Scenario = {
  schemaVersion: 1,
  id: 'skip-then-continue',
  slug: 'skip-then-continue',
  contentVersion: 1,
  locale: 'ja-JP',
  title: '途中を飛ばすケース',
  summary: '分岐で代替ファイルを飛ばし、その先の判断を続ける回帰テスト用ケース。',
  startSceneId: 'first-decision',
  characters: [],
  scenes: [
    {
      id: 'first-decision',
      kind: 'decision',
      title: '最初の判断',
      context: '二つの進行先から選ぶ。',
      prompt: 'どちらへ進む？',
      choices: [
        { id: 'skip-middle', label: '代替ファイルを飛ばす', outcomeId: 'skip-middle-outcome' },
        { id: 'visit-middle', label: '代替ファイルへ進む', outcomeId: 'visit-middle-outcome' },
      ],
    },
    {
      id: 'alternate-decision',
      kind: 'decision',
      title: '代替の判断',
      context: 'もう一つの分岐だけで訪れる。',
      prompt: 'ケースを終える？',
      choices: [
        {
          id: 'finish-alternate',
          label: '代替経路を完了する',
          outcomeId: 'finish-alternate-outcome',
        },
        {
          id: 'finish-alternate-too',
          label: '別の方法で完了する',
          outcomeId: 'finish-alternate-outcome',
        },
      ],
    },
    {
      id: 'final-decision',
      kind: 'decision',
      title: '最後の判断',
      context: '飛ばした先で最後の判断をする。',
      prompt: 'ケースを終える？',
      choices: [
        { id: 'finish-final', label: 'ケースを完了する', outcomeId: 'finish-final-outcome' },
        {
          id: 'finish-final-too',
          label: '別の対応で完了する',
          outcomeId: 'finish-final-outcome',
        },
      ],
    },
    {
      id: 'complete',
      kind: 'terminal',
      title: '完了',
      context: '分岐した経路を完了した。',
      completion: { title: 'ケース完了', summary: '選んだ経路だけを記録した。' },
    },
  ],
  outcomes: [
    {
      id: 'skip-middle-outcome',
      category: 'strong',
      consequence: '代替ファイルを飛ばした。',
      feedback: '選んだ分岐の先へ進む。',
      recommendedExpression: '次の判断へ進みます。',
      acceptableAlternatives: [],
      effects: [],
      nextSceneId: 'final-decision',
    },
    {
      id: 'visit-middle-outcome',
      category: 'mixed',
      consequence: '代替ファイルへ進んだ。',
      feedback: 'もう一つの有効な分岐を選んだ。',
      recommendedExpression: '代替案を確認します。',
      acceptableAlternatives: [],
      effects: [],
      nextSceneId: 'alternate-decision',
    },
    {
      id: 'finish-alternate-outcome',
      category: 'mixed',
      consequence: '代替経路を完了した。',
      feedback: 'この経路も終端へ到達する。',
      recommendedExpression: '対応を完了します。',
      acceptableAlternatives: [],
      effects: [],
      nextSceneId: 'complete',
    },
    {
      id: 'finish-final-outcome',
      category: 'strong',
      consequence: '選んだ経路を完了した。',
      feedback: '飛ばしたファイルを進行表示に含めない。',
      recommendedExpression: 'この経路を完了します。',
      acceptableAlternatives: [],
      effects: [],
      nextSceneId: 'complete',
    },
  ],
}

const loopingScenario: Scenario = {
  schemaVersion: 1,
  id: 'loop-then-complete',
  slug: 'loop-then-complete',
  contentVersion: 1,
  locale: 'ja-JP',
  title: '繰り返して完了するケース',
  summary: '同じ判断を再訪してから完了する回帰テスト用ケース。',
  startSceneId: 'repeated-decision',
  characters: [],
  flags: [{ id: 'may-finish', label: '完了できる', initial: false }],
  scenes: [
    {
      id: 'repeated-decision',
      kind: 'decision',
      title: '繰り返す判断',
      context: '一度確認すると完了を選べる。',
      prompt: '次にどうする？',
      choices: [
        { id: 'repeat-once', label: 'もう一度確認する', outcomeId: 'repeat-once-outcome' },
        {
          id: 'finish-loop',
          label: 'ケースを完了する',
          outcomeId: 'finish-loop-outcome',
          conditions: [{ kind: 'flagEquals', flagId: 'may-finish', value: true }],
        },
      ],
    },
    {
      id: 'complete',
      kind: 'terminal',
      title: '完了',
      context: '同じ判断を再訪して完了した。',
      completion: { title: 'ケース完了', summary: '二回の訪問を個別に記録した。' },
    },
  ],
  outcomes: [
    {
      id: 'repeat-once-outcome',
      category: 'mixed',
      consequence: '同じ判断へ戻った。',
      feedback: '再確認後は完了を選べる。',
      recommendedExpression: 'もう一度確認します。',
      acceptableAlternatives: [],
      effects: [{ kind: 'setFlag', flagId: 'may-finish', value: true }],
      nextSceneId: 'repeated-decision',
    },
    {
      id: 'finish-loop-outcome',
      category: 'strong',
      consequence: '確認を終えて完了した。',
      feedback: '再訪した判断も個別の履歴として残る。',
      recommendedExpression: '確認を完了します。',
      acceptableAlternatives: [],
      effects: [],
      nextSceneId: 'complete',
    },
  ],
}

function createAnalytics(): { analytics: ValidationAnalytics; track: ReturnType<typeof vi.fn> } {
  const track = vi.fn()
  return { analytics: { track }, track }
}

async function startCase() {
  fireEvent.click(await screen.findByRole('button', { name: 'ケースを開始' }))
}

function chooseFirstOption() {
  const choices = screen.getByRole('group', { name: 'あなたの判断' })
  fireEvent.click(within(choices).getAllByRole('button')[0]!)
}

function clickWithoutNavigation(link: HTMLElement, init: MouseEventInit = {}) {
  link.addEventListener('click', (event) => event.preventDefault(), { once: true })
  fireEvent.click(link, init)
}

function auxiliaryClickWithoutNavigation(link: HTMLElement, button = 1) {
  link.addEventListener('auxclick', (event) => event.preventDefault(), { once: true })
  fireEvent(
    link,
    new MouseEvent('auxclick', { bubbles: true, cancelable: true, button }),
  )
}

function expectCompletedBranchPath() {
  const progress = screen.getByRole('navigation', { name: 'ケース進行' })
  expect(within(progress).getAllByRole('listitem')).toHaveLength(1)
  expect(within(progress).getByText('配属初日の挨拶')).toBeInTheDocument()
  expect(within(progress).queryByText('曖昧な依頼を受ける')).not.toBeInTheDocument()
  expect(within(progress).getByText('済')).toBeInTheDocument()
  expect(screen.getByText('1 / 1')).toBeInTheDocument()
}

describe('Career Game playable slice', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('introduces the anonymous free case on its own semantic product surface', async () => {
    renderGame()

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { level: 1, name: '新人社員生存戦' }),
    ).toBeInTheDocument()
    expect(screen.getByText('職場シミュレーション')).toBeInTheDocument()
    expect(screen.getByText('無料・ゲストプレイ')).toBeInTheDocument()
    expect(
      screen.getByText(/判断するたびに、その場の結果と職場語用論の解説を確認/),
    ).toBeInTheDocument()
    expect(screen.getByText('全5場面')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'ケースを開始' })).toBeEnabled()
  })

  it('keeps the generic case selector available after play starts', async () => {
    renderGame(null, undefined, undefined, false, rookieSurvivalScenario, careerGameScenarios)

    await startCase()

    expect(screen.getByRole('heading', { level: 2, name: 'ケースを選ぶ' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /取引先との一手/ })).toHaveAttribute(
      'href',
      '/cases/customer-communication',
    )
    chooseFirstOption()
    expect(screen.getByRole('heading', { level: 2, name: 'ケースを選ぶ' })).toBeInTheDocument()
  })

  it('does not promise a fixed file count for branching or looping cases', async () => {
    const branching = renderGame(null, undefined, undefined, false, branchingScenario)
    expect(await screen.findByRole('heading', { name: '分岐ケース' })).toBeInTheDocument()
    expect(screen.getByText('経路により変動')).toBeInTheDocument()
    expect(screen.queryByText(/^全\d+場面$/)).not.toBeInTheDocument()
    branching.unmount()

    renderGame(null, undefined, undefined, false, loopingScenario)
    expect(await screen.findByRole('heading', { name: '繰り返して完了するケース' })).toBeInTheDocument()
    expect(screen.getByText('経路により変動')).toBeInTheDocument()
    expect(screen.queryByText(/^全\d+場面$/)).not.toBeInTheDocument()
  })

  it('moves a valid terminal-start guest case directly from intro to completion', async () => {
    expect(validateScenario(terminalStartScenario)).toEqual({
      ok: true,
      value: terminalStartScenario,
    })
    const { analytics, track } = createAnalytics()
    renderGame(null, undefined, analytics, false, terminalStartScenario)

    expect(
      await screen.findByRole('heading', { name: '開始時点で完了するケース' }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(track.mock.calls.map(([event]) => event)).toEqual([
        { event: 'case_viewed', scenarioId: 'terminal-start' },
      ])
    })
    await startCase()

    const completion = await screen.findByRole('heading', { level: 1, name: 'ケース完了' })
    await waitFor(() => expect(completion).toHaveFocus())
    expect(screen.getByText('ケースを開始し、完了画面を表示しました。')).toBeInTheDocument()
    expect(screen.getByText('0 / 0')).toBeInTheDocument()
    expect(screen.queryByText('判断の内訳')).not.toBeInTheDocument()
    expect(screen.queryByText(/別の選択も試してみよう/)).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'ケース進行' })).not.toBeInTheDocument()
    expect(completion.closest('.game-layout')).toHaveClass('game-layout--without-progress')
    const saved = loadGameSession(terminalStartScenario, window.localStorage)
    expect(saved?.state.status).toBe('completed')
    expect(saved?.state.history).toHaveLength(0)
    expect(track.mock.calls.map(([event]) => event)).toEqual([
      { event: 'case_viewed', scenarioId: 'terminal-start' },
      { event: 'case_started', scenarioId: 'terminal-start' },
    ])
  })

  it('does not invent a duration for a catalog-supplied scenario', async () => {
    renderGame(null, undefined, undefined, false, terminalStartScenario)

    expect(
      await screen.findByRole('heading', { name: '開始時点で完了するケース' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('所要時間')).not.toBeInTheDocument()
    expect(screen.queryByText('約 8–10 分')).not.toBeInTheDocument()
  })

  it('uses the required prompt as the heading and rail label for an untitled decision', async () => {
    const scenario = structuredClone(rookieSurvivalScenario)
    scenario.id = 'untitled-decision'
    scenario.slug = 'untitled-decision'
    const firstDecision = scenario.scenes.find(
      (scene) => scene.id === scenario.startSceneId && scene.kind === 'decision',
    )
    if (!firstDecision || firstDecision.kind !== 'decision') {
      throw new Error('expected a starting decision scene')
    }
    delete firstDecision.title
    expect(validateScenario(scenario)).toEqual({ ok: true, value: scenario })

    renderGame(null, undefined, undefined, false, scenario)
    await startCase()

    expect(screen.getByRole('heading', { level: 1, name: firstDecision.prompt })).toHaveFocus()
    expect(
      within(screen.getByRole('navigation', { name: 'ケース進行' }))
        .getByText(firstDecision.prompt),
    ).toBeInTheDocument()

    chooseFirstOption()
    expect(
      within(screen.getByRole('article', { name: '判断の結果' }))
        .getByText(firstDecision.prompt),
    ).toBeInTheDocument()
  })

  it('supports keyboard activation and moves focus across each case view', async () => {
    const user = userEvent.setup()
    renderGame()

    const startButton = await screen.findByRole('button', { name: 'ケースを開始' })
    startButton.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('heading', { name: '配属初日の挨拶' })).toHaveFocus()

    for (let file = 1; file <= 5; file += 1) {
      const choices = screen.getByRole('group', { name: 'あなたの判断' })
      const choice = within(choices).getAllByRole('button')[0]!
      choice.focus()
      await user.keyboard('{Enter}')
      expect(screen.getByRole('heading', { name: '判断の結果' })).toHaveFocus()

      const continueButton = screen.getByRole('button', {
        name: file === 5 ? '結果を見る' : '次の場面へ',
      })
      continueButton.focus()
      await user.keyboard('{Enter}')

      if (file === 5) {
        expect(screen.getByRole('heading', { name: 'ケース完了' })).toHaveFocus()
      } else {
        expect(screen.getByText(`場面 ${String(file + 1).padStart(2, '0')} / 05`)).toBeInTheDocument()
        expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
      }
    }
  })

  it('plays the five-file golden path through consequence feedback and completion', async () => {
    const { analytics, track } = createAnalytics()
    renderGame(null, undefined, analytics)
    await startCase()

    for (let file = 1; file <= 5; file += 1) {
      expect(screen.getByText(`場面 ${String(file).padStart(2, '0')} / 05`)).toBeInTheDocument()
      chooseFirstOption()
      expect(
        screen.getByRole('heading', { level: 1, name: '判断の結果' }),
      ).toBeInTheDocument()
      expect(screen.getByText('信頼 +1')).toBeInTheDocument()
      fireEvent.click(
        screen.getByRole('button', { name: file === 5 ? '結果を見る' : '次の場面へ' }),
      )
    }

    expect(screen.getByRole('heading', { level: 1, name: 'ケース完了' })).toBeInTheDocument()
    expect(screen.getByText('5 / 5')).toBeInTheDocument()
    expect(screen.getByText('信頼 5')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'もう一度プレイ' })).toBeEnabled()

    const saved = loadGameSession(rookieSurvivalScenario, window.localStorage)
    expect(saved?.state.status).toBe('completed')
    expect(saved?.state.history).toHaveLength(5)
    await waitFor(() => {
      const analyticsEvents = track.mock.calls.map(([event]) => event)
      expect(analyticsEvents).toHaveLength(8)
      expect(analyticsEvents.filter((event) => event.event === 'case_viewed')).toEqual([
        { event: 'case_viewed', scenarioId: 'rookie-survival' },
      ])
      expect(analyticsEvents.filter((event) => event.event === 'case_started')).toEqual([
        { event: 'case_started', scenarioId: 'rookie-survival' },
      ])
      expect(analyticsEvents.filter((event) => event.event === 'case_outcome')).toEqual(
        Array.from({ length: 5 }, () => ({
          event: 'case_outcome',
          scenarioId: 'rookie-survival',
          outcomeCategory: 'strong',
        })),
      )
      expect(analyticsEvents.filter((event) => event.event === 'case_completed')).toEqual([
        { event: 'case_completed', scenarioId: 'rookie-survival' },
      ])
    })
  })

  it('announces only the completed guest path when a branch skips a decision', async () => {
    renderGame(null, undefined, undefined, false, branchingScenario)
    await startCase()
    chooseFirstOption()
    fireEvent.click(screen.getByRole('button', { name: '結果を見る' }))

    expect(branchingScenario.scenes.filter((scene) => scene.kind === 'decision')).toHaveLength(2)
    expect(loadGameSession(branchingScenario, window.localStorage)?.state.history).toHaveLength(1)
    expect(screen.getByText('1場面を完了しました。')).toBeInTheDocument()
    expectCompletedBranchPath()
  })

  it('keeps the actual branch path active when play skips an alternate decision', async () => {
    expect(validateScenario(skipThenContinueScenario)).toEqual({
      ok: true,
      value: skipThenContinueScenario,
    })
    renderGame(null, undefined, undefined, false, skipThenContinueScenario)
    await startCase()
    expect(screen.getByText('場面 01')).toBeInTheDocument()
    expect(screen.queryByText(/^場面 01 \/ /)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /代替ファイルを飛ばす/ }))
    let progress = screen.getByRole('navigation', { name: 'ケース進行' })
    let files = within(progress).getAllByRole('listitem')
    expect(files).toHaveLength(2)
    expect(files[0]).toHaveAttribute('data-state', 'active')
    expect(files[0]).toHaveAttribute('aria-current', 'step')
    expect(files[0]).toHaveTextContent('最初の判断')
    expect(files[1]).toHaveAttribute('data-state', 'pending')
    expect(files[1]).toHaveTextContent('最後の判断')
    expect(within(progress).getAllByRole('listitem', { current: 'step' })).toHaveLength(1)
    expect(within(progress).queryByText('代替の判断')).not.toBeInTheDocument()
    expect(screen.getByText('場面 01')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '次の場面へ' }))
    expect(screen.getByRole('heading', { level: 1, name: '最後の判断' })).toBeInTheDocument()
    progress = screen.getByRole('navigation', { name: 'ケース進行' })
    files = within(progress).getAllByRole('listitem')
    expect(files).toHaveLength(2)
    expect(files[0]).toHaveAttribute('data-state', 'complete')
    expect(files[0]).toHaveTextContent('最初の判断')
    expect(files[1]).toHaveAttribute('data-state', 'active')
    expect(files[1]).toHaveAttribute('aria-current', 'step')
    expect(files[1]).toHaveTextContent('最後の判断')
    expect(within(progress).getAllByRole('listitem', { current: 'step' })).toHaveLength(1)
    expect(within(progress).queryByText('代替の判断')).not.toBeInTheDocument()
    expect(screen.getByText('場面 02')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /ケースを完了する/ }))
    progress = screen.getByRole('navigation', { name: 'ケース進行' })
    files = within(progress).getAllByRole('listitem')
    expect(files).toHaveLength(2)
    expect(files[0]).toHaveAttribute('data-state', 'complete')
    expect(files[1]).toHaveAttribute('data-state', 'active')
    expect(files[1]).toHaveTextContent('最後の判断')
    expect(within(progress).getAllByRole('listitem', { current: 'step' })).toHaveLength(1)
    expect(within(progress).queryByText('代替の判断')).not.toBeInTheDocument()
    expect(screen.getByText('場面 02')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '結果を見る' }))
    progress = screen.getByRole('navigation', { name: 'ケース進行' })
    files = within(progress).getAllByRole('listitem')
    expect(files).toHaveLength(2)
    expect(files.every((file) => file.dataset.state === 'complete')).toBe(true)
    expect(within(progress).queryByRole('listitem', { current: 'step' })).not.toBeInTheDocument()
    expect(within(progress).queryByText('代替の判断')).not.toBeInTheDocument()
    expect(screen.getByText('2 / 2')).toBeInTheDocument()
  })

  it('tracks repeated decision visits through play, feedback, and completion', async () => {
    expect(validateScenario(loopingScenario)).toEqual({ ok: true, value: loopingScenario })
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      renderGame(null, undefined, undefined, false, loopingScenario)
      await startCase()
      expect(screen.getByText('場面 01')).toBeInTheDocument()
      expect(screen.queryByText(/^場面 01 \/ /)).not.toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: /もう一度確認する/ }))

      let progress = screen.getByRole('navigation', { name: 'ケース進行' })
      let files = within(progress).getAllByRole('listitem')
      expect(files).toHaveLength(2)
      expect(files[0]).toHaveAttribute('data-state', 'active')
      expect(files[1]).toHaveAttribute('data-state', 'pending')
      expect(within(progress).getAllByText('繰り返す判断')).toHaveLength(2)
      expect(within(progress).getAllByRole('listitem', { current: 'step' })).toHaveLength(1)
      expect(screen.getByText('場面 01')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: '次の場面へ' }))
      expect(screen.getByText('場面 02')).toBeInTheDocument()
      progress = screen.getByRole('navigation', { name: 'ケース進行' })
      files = within(progress).getAllByRole('listitem')
      expect(files).toHaveLength(2)
      expect(files[0]).toHaveAttribute('data-state', 'complete')
      expect(files[1]).toHaveAttribute('data-state', 'active')
      expect(files[1]).toHaveAttribute('aria-current', 'step')
      expect(within(progress).getAllByText('繰り返す判断')).toHaveLength(2)
      expect(within(progress).getAllByRole('listitem', { current: 'step' })).toHaveLength(1)

      fireEvent.click(screen.getByRole('button', { name: /ケースを完了する/ }))
      progress = screen.getByRole('navigation', { name: 'ケース進行' })
      files = within(progress).getAllByRole('listitem')
      expect(files).toHaveLength(2)
      expect(files[0]).toHaveAttribute('data-state', 'complete')
      expect(files[1]).toHaveAttribute('data-state', 'active')
      expect(within(progress).getAllByRole('listitem', { current: 'step' })).toHaveLength(1)
      expect(screen.getByText('場面 02')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: '結果を見る' }))
      progress = screen.getByRole('navigation', { name: 'ケース進行' })
      files = within(progress).getAllByRole('listitem')
      expect(files).toHaveLength(2)
      expect(files.every((file) => file.dataset.state === 'complete')).toBe(true)
      expect(within(progress).queryByRole('listitem', { current: 'step' })).not.toBeInTheDocument()
      expect(screen.getByText('2 / 2')).toBeInTheDocument()
      expect(consoleError).not.toHaveBeenCalled()
    } finally {
      consoleError.mockRestore()
    }
  })

  it.each(careerGameScenarios)(
    'restores pending consequence feedback after a reload for %s',
    async (scenario) => {
      const firstRender = renderGame(null, undefined, undefined, false, scenario)
      await startCase()
      chooseFirstOption()
      expect(screen.getByRole('heading', { name: '判断の結果' })).toBeInTheDocument()
      expect(loadGameSession(scenario, window.localStorage)?.state.history).toHaveLength(1)
      firstRender.unmount()

      renderGame(null, undefined, undefined, false, scenario)
      expect(await screen.findByRole('heading', { name: '判断の結果' })).toBeInTheDocument()
      expect(screen.getByText('場面 01 / 05')).toBeInTheDocument()
      expect(document.querySelector('[aria-current="step"]')).toHaveTextContent(
        scenario.scenes.find((scene) => scene.id === scenario.startSceneId)?.title ?? '',
      )
      fireEvent.click(screen.getByRole('button', { name: '次の場面へ' }))
      expect(screen.getByText('場面 02 / 05')).toBeInTheDocument()
    },
  )

  it('resumes the next file after feedback has been acknowledged', async () => {
    const firstRender = renderGame()
    await startCase()
    chooseFirstOption()
    fireEvent.click(screen.getByRole('button', { name: '次の場面へ' }))
    expect(screen.getByRole('heading', { name: '曖昧な依頼を受ける' })).toBeInTheDocument()
    firstRender.unmount()

    renderGame()
    expect(await screen.findByRole('heading', { name: '曖昧な依頼を受ける' })).toBeInTheDocument()
    expect(screen.getByText('場面 02 / 05')).toBeInTheDocument()
  })

  it('keeps the current step fully inside the horizontal rail on advance, resume and replay', async () => {
    const railWidth = 350
    const stepWidth = 210
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const rail = this.closest('.case-progress')
      if (this === rail) return new DOMRect(20, 100, railWidth, 60)
      if (rail && this.tagName === 'LI') {
        const index = [...this.parentElement!.children].indexOf(this)
        return new DOMRect(20 + index * stepWidth - rail.scrollLeft, 120, stepWidth, 40)
      }
      return new DOMRect()
    })
    const pageScroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const expectCurrentStepVisible = () => {
      const rail = screen.getByRole('navigation', { name: 'ケース進行' })
      const step = rail.querySelector('[aria-current="step"]')!.getBoundingClientRect()
      expect(step.left).toBeGreaterThanOrEqual(20)
      expect(step.right).toBeLessThanOrEqual(20 + railWidth)
    }
    try {
      const firstRender = renderGame()
      await startCase()
      for (let file = 1; file < 5; file += 1) {
        chooseFirstOption()
        fireEvent.click(screen.getByRole('button', { name: '次の場面へ' }))
        expectCurrentStepVisible()
        expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
      }
      firstRender.unmount()

      renderGame()
      expect(await screen.findByText('場面 05 / 05')).toBeInTheDocument()
      expectCurrentStepVisible()
      expect(document.body).toHaveFocus()

      chooseFirstOption()
      fireEvent.click(screen.getByRole('button', { name: '結果を見る' }))
      fireEvent.click(screen.getByRole('button', { name: 'もう一度プレイ' }))
      const restart = screen.queryByRole('button', { name: 'ケースを開始' })
      if (restart) fireEvent.click(restart)
      expect(screen.getByText('場面 01 / 05')).toBeInTheDocument()
      expectCurrentStepVisible()
      expect(pageScroll).not.toHaveBeenCalled()
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('brings the current step back when the rail turns horizontal or narrows, and otherwise keeps a manual scroll', async () => {
    const stepWidth = 210
    let layout = { horizontal: false, width: 240 }
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const rail = this.closest('.case-progress')
      if (this === rail) return new DOMRect(20, 100, layout.width, 60)
      if (rail && this.tagName === 'LI') {
        const index = [...this.parentElement!.children].indexOf(this)
        return layout.horizontal
          ? new DOMRect(20 + index * stepWidth - rail.scrollLeft, 120, stepWidth, 40)
          : new DOMRect(20, 120 + index * 40, layout.width, 40)
      }
      return new DOMRect()
    })
    const pageScroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView')
    const resizeTo = (next: typeof layout) => {
      layout = next
      fireEvent(window, new Event('resize'))
    }
    try {
      renderGame()
      await startCase()
      for (let file = 1; file < 5; file += 1) {
        chooseFirstOption()
        fireEvent.click(screen.getByRole('button', { name: '次の場面へ' }))
      }
      const rail = screen.getByRole('navigation', { name: 'ケース進行' })
      const expectSceneFiveVisible = () => {
        const current = rail.querySelector('[aria-current="step"]')!
        expect(current).toHaveTextContent('05')
        const step = current.getBoundingClientRect()
        expect(step.left).toBeGreaterThanOrEqual(20)
        expect(step.right).toBeLessThanOrEqual(20 + layout.width)
      }
      const choice = within(screen.getByRole('group', { name: 'あなたの判断' })).getAllByRole('button')[0]!
      choice.focus()

      resizeTo({ horizontal: true, width: 600 })
      expectSceneFiveVisible()

      // The browser stops at the end of the scroll range, so step five sits at the right edge.
      rail.scrollLeft = 5 * stepWidth - 600
      expectSceneFiveVisible()
      resizeTo({ horizontal: true, width: 350 })
      expectSceneFiveVisible()

      // A mobile address bar resizes only the viewport height.
      rail.scrollLeft = 0
      resizeTo({ horizontal: true, width: 350 })
      expect(rail.scrollLeft).toBe(0)

      expect(choice).toHaveFocus()
      expect(pageScroll).not.toHaveBeenCalled()
      expect(scrollIntoView).not.toHaveBeenCalled()
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('pins the rail label while its steps scroll, and leaves the desktop rail a plain block', async () => {
    renderGame()
    await startCase()
    const rail = screen.getByRole('navigation', { name: 'ケース進行' })
    expect(rail).toHaveClass('case-progress')
    // Sticky holds only against the scrolling rail itself, so the label must be its direct child.
    expect(rail.querySelector(':scope > .case-progress__label')).not.toBeNull()

    const style = document.createElement('style')
    style.textContent = readFileSync(join(process.cwd(), 'apps/career-game/src/shell.css'), 'utf8')
    document.head.append(style)
    try {
      const base = Array.from(style.sheet!.cssRules)
      const desktopOnly = base
        .filter((rule): rule is CSSMediaRule => rule instanceof CSSMediaRule
          && rule.conditionText.replace(/\s/g, '') === '(min-width:64rem)')
        .flatMap((rule) => Array.from(rule.cssRules))
      expect(desktopOnly.length).toBeGreaterThan(0)
      // One selector has one specificity, so its last declaration wins.
      const value = (rules: CSSRule[], selector: string, property: string) => rules
        .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule
          && rule.selectorText.split(',').some((part) => part.trim() === selector))
        .map((rule) => rule.style.getPropertyValue(property))
        .filter(Boolean)
        .at(-1)
      const desktop = [...base, ...desktopOnly]

      // Grid gives the label an area as wide as all the steps; in block layout it
      // would be only as wide as the viewport and have no room to stick.
      expect(value(base, '.case-progress', 'display')).toBe('grid')
      expect(value(base, '.case-progress', 'overflow-x')).toBe('auto')
      expect(value(base, '.case-progress__label', 'position')).toBe('sticky')
      expect(value(base, '.case-progress__label', 'inset-inline-start')).toMatch(/^0(px)?$/)
      expect(value(base, '.case-progress__label', 'justify-self')).toMatch(/^(self-)?start$/)

      expect(value(desktop, '.case-progress', 'display')).toBe('block')
      expect(value(desktop, '.case-progress', 'overflow')).toBe('visible')
      expect(value(desktop, '.case-progress', 'position')).toBe('sticky')
    } finally {
      style.remove()
    }
  })

  it('shows strong, mixed and risky outcomes with their own label and one neutral presentation', async () => {
    const expected = [
      ['目的への賛意を示し、根拠と代案を短く相談する', '効果的な判断'],
      ['その場ではうなずき、後で詳細なデータをメールする', '状況次第の判断'],
      ['「その日程は無理です」と結論だけを伝える', 'リスクのある判断'],
    ] as const
    const presentations = new Set<string>()

    for (const [choice, label] of expected) {
      window.localStorage.clear()
      const view = renderGame(null, undefined, undefined, false, upwardDisagreementScenario)
      await startCase()
      const user = userEvent.setup()
      const choiceButton = screen.getByRole('button', { name: choice })
      choiceButton.focus()
      await user.keyboard('{Enter}')

      const verdict = screen.getByText(label)
      const sheet = verdict.closest('article')!
      expect(screen.getByRole('heading', { name: '判断の結果' })).toHaveFocus()
      expect(sheet).not.toHaveTextContent(/正解|不正解|[〇×]/)
      presentations.add(`${sheet.className}|${verdict.parentElement!.className}|${verdict.className}`)
      view.unmount()
    }

    expect([...presentations]).toHaveLength(1)
  })

  it('commits a rapid repeated choice only once', async () => {
    const { analytics, track } = createAnalytics()
    renderGame(null, undefined, analytics)
    await startCase()
    const choices = screen.getByRole('group', { name: 'あなたの判断' })
    const choice = within(choices).getAllByRole('button')[0]!

    fireEvent.click(choice)
    fireEvent.click(choice)

    const saved = loadGameSession(rookieSurvivalScenario, window.localStorage)
    expect(saved?.state.history).toHaveLength(1)
    expect(
      track.mock.calls.filter(([event]) => event.event === 'case_outcome'),
    ).toHaveLength(1)
  })

  it.each(careerGameScenarios)(
    'clears the checkpoint and returns to the case file on replay for %s',
    async (scenario) => {
      const { analytics, track } = createAnalytics()
      renderGame(null, undefined, analytics, false, scenario)
      await startCase()

      for (let file = 1; file <= 5; file += 1) {
        chooseFirstOption()
        fireEvent.click(
          screen.getByRole('button', { name: file === 5 ? '結果を見る' : '次の場面へ' }),
        )
      }

      fireEvent.click(screen.getByRole('button', { name: 'もう一度プレイ' }))
      expect(screen.getByRole('heading', { level: 1, name: scenario.title })).toBeInTheDocument()
      expect(loadGameSession(scenario, window.localStorage)).toBeNull()
      expect(
        track.mock.calls.filter(([event]) => event.event === 'case_replayed'),
      ).toEqual([[{ event: 'case_replayed', scenarioId: scenario.id }]])
    },
  )

  it('tracks a Case view once through the development StrictMode effect cycle', async () => {
    const { analytics, track } = createAnalytics()
    renderGame(null, undefined, analytics, true)

    expect(await screen.findByRole('heading', { name: '新人社員生存戦' })).toBeInTheDocument()
    await waitFor(() => {
      expect(
        track.mock.calls.filter(([event]) => event.event === 'case_viewed'),
      ).toEqual([[{ event: 'case_viewed', scenarioId: 'rookie-survival' }]])
    })
  })

  it('tracks a new Case view after a real page-surface remount', async () => {
    const { analytics, track } = createAnalytics()
    const first = renderGame(null, undefined, analytics, true)
    expect(await screen.findByRole('heading', { name: '新人社員生存戦' })).toBeInTheDocument()
    await waitFor(() => {
      expect(
        track.mock.calls.filter(([event]) => event.event === 'case_viewed'),
      ).toEqual([[{ event: 'case_viewed', scenarioId: 'rookie-survival' }]])
    })
    first.unmount()

    renderGame(null, undefined, analytics, true)
    expect(await screen.findByRole('heading', { name: '新人社員生存戦' })).toBeInTheDocument()
    await waitFor(() => {
      expect(
        track.mock.calls.filter(([event]) => event.event === 'case_viewed'),
      ).toEqual([
        [{ event: 'case_viewed', scenarioId: 'rookie-survival' }],
        [{ event: 'case_viewed', scenarioId: 'rookie-survival' }],
      ])
    })
  })

  it('tracks rapid Game-to-Library product-switch activation only once', async () => {
    const { analytics, track } = createAnalytics()
    renderGame(null, undefined, analytics)

    const productSwitch = await screen.findByRole('link', { name: '学習サイトのホームへ' })
    expect(productSwitch).toHaveAttribute('href', 'https://business-japanese-hub.pages.dev/')
    clickWithoutNavigation(productSwitch)
    clickWithoutNavigation(productSwitch)

    expect(
      track.mock.calls.filter(([event]) => event.event === 'cross_product_link_clicked'),
    ).toEqual([
      [
        {
          event: 'cross_product_link_clicked',
          scenarioId: 'rookie-survival',
          direction: 'career_game_to_library',
        },
      ],
    ])
  })

  it('tracks rapid contextual Game-to-Library activation only once', async () => {
    const { analytics, track } = createAnalytics()
    renderGame(null, undefined, analytics)

    await startCase()
    chooseFirstOption()
    const relatedReading = screen.getByRole('link', { name: '関連教材を読む' })
    expect(relatedReading).toHaveAttribute(
      'href',
      'https://business-japanese-hub.pages.dev/library-link?bookId=book-sample-bj-keigo&chapterId=ch-2',
    )
    clickWithoutNavigation(relatedReading)
    clickWithoutNavigation(relatedReading)

    expect(
      track.mock.calls.filter(([event]) => event.event === 'cross_product_link_clicked'),
    ).toEqual([
      [
        {
          event: 'cross_product_link_clicked',
          scenarioId: 'rookie-survival',
          direction: 'career_game_to_library',
        },
      ],
    ])
  })

  it('tracks middle-button movement for both Game-to-Library targets', async () => {
    const { analytics, track } = createAnalytics()
    renderGame(null, undefined, analytics)

    const productSwitch = await screen.findByRole('link', { name: '学習サイトのホームへ' })
    auxiliaryClickWithoutNavigation(productSwitch)
    auxiliaryClickWithoutNavigation(productSwitch)

    await startCase()
    chooseFirstOption()
    const relatedReading = screen.getByRole('link', { name: '関連教材を読む' })
    auxiliaryClickWithoutNavigation(relatedReading)
    auxiliaryClickWithoutNavigation(relatedReading)
    auxiliaryClickWithoutNavigation(relatedReading, 2)

    expect(
      track.mock.calls.filter(([event]) => event.event === 'cross_product_link_clicked'),
    ).toEqual([
      [
        {
          event: 'cross_product_link_clicked',
          scenarioId: 'rookie-survival',
          direction: 'career_game_to_library',
        },
      ],
      [
        {
          event: 'cross_product_link_clicked',
          scenarioId: 'rookie-survival',
          direction: 'career_game_to_library',
        },
      ],
    ])
  })

  it('deduplicates rapid modified activation per link and tracks later genuine movements', async () => {
    const { analytics, track } = createAnalytics()
    renderGame(null, undefined, analytics)
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1_000)

    try {
      const productSwitch = await screen.findByRole('link', { name: '学習サイトのホームへ' })
      clickWithoutNavigation(productSwitch, { metaKey: true })
      clickWithoutNavigation(productSwitch, { metaKey: true })

      await startCase()
      chooseFirstOption()
      const relatedReading = screen.getByRole('link', { name: '関連教材を読む' })
      clickWithoutNavigation(relatedReading, { ctrlKey: true })
      clickWithoutNavigation(relatedReading, { ctrlKey: true })

      expect(
        track.mock.calls.filter(([event]) => event.event === 'cross_product_link_clicked'),
      ).toHaveLength(2)

      clock.mockReturnValue(1_500)
      clickWithoutNavigation(productSwitch, { metaKey: true })
      clickWithoutNavigation(relatedReading, { ctrlKey: true })

      expect(
        track.mock.calls.filter(([event]) => event.event === 'cross_product_link_clicked'),
      ).toHaveLength(4)
    } finally {
      clock.mockRestore()
    }
  })

  it('keeps anonymous play available when analytics throws', async () => {
    const analytics: ValidationAnalytics = {
      track: vi.fn(() => {
        throw new Error('analytics unavailable')
      }),
    }
    renderGame(null, undefined, analytics)

    await startCase()
    expect(screen.getByRole('heading', { name: '配属初日の挨拶' })).toBeInTheDocument()
    chooseFirstOption()
    expect(screen.getByRole('heading', { name: '判断の結果' })).toBeInTheDocument()
  })

  it('does not count restored completed guest state as a new completion', async () => {
    saveGameSession(
      rookieSurvivalScenario,
      { state: completedRemoteProgress().snapshot.state },
      window.localStorage,
    )
    const { analytics, track } = createAnalytics()
    renderGame(null, undefined, analytics)

    expect(await screen.findByRole('heading', { name: 'ケース完了' })).toBeInTheDocument()
    await waitFor(() => {
      expect(track.mock.calls.map(([event]) => event)).toEqual([
        { event: 'case_viewed', scenarioId: 'rookie-survival' },
      ])
    })
  })

  it('restores the shared account identity while keeping progress device-local', async () => {
    renderGame({ id: 'shared-user', email: 'shared@example.com' })

    expect(await screen.findByText('shared@example.com')).toBeInTheDocument()
    expect(screen.getByText('進行はこの端末にのみ保存されます')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'ケースを開始' })).toBeEnabled()
  })

  it('signs into an existing shared account without blocking guest play', async () => {
    const { authClient } = renderGame()

    fireEvent.click(await screen.findByRole('button', { name: '共通アカウントでログイン' }))
    fireEvent.change(screen.getByLabelText('メールアドレス'), {
      target: { value: ' shared@example.com ' },
    })
    fireEvent.change(screen.getByLabelText('パスワード'), {
      target: { value: 'correct-password' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'ログイン' }))

    expect(await screen.findByText('shared@example.com')).toBeInTheDocument()
    expect(authClient.signInWithPassword).toHaveBeenCalledWith({
      email: 'shared@example.com',
      password: 'correct-password',
    })
    expect(screen.getByRole('button', { name: 'ケースを開始' })).toBeEnabled()
  })

  it('signs out of the shared account without clearing guest progress', async () => {
    const { authClient } = renderGame({ id: 'shared-user', email: 'shared@example.com' })

    expect(await screen.findByText('shared@example.com')).toBeInTheDocument()
    await startCase()
    expect(loadGameSession(rookieSurvivalScenario, window.localStorage)).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'ログアウト' }))

    expect(await screen.findByText('無料・ゲストプレイ')).toBeInTheDocument()
    expect(authClient.signOut).toHaveBeenCalledOnce()
    expect(loadGameSession(rookieSurvivalScenario, window.localStorage)).not.toBeNull()
  })

  it('keeps guest play available and hides provider details when sign-in fails', async () => {
    const { authClient } = renderGame()
    vi.mocked(authClient.signInWithPassword).mockRejectedValue(
      new Error('provider trace for private@example.com'),
    )

    fireEvent.click(await screen.findByRole('button', { name: '共通アカウントでログイン' }))
    fireEvent.change(screen.getByLabelText('メールアドレス'), {
      target: { value: 'private@example.com' },
    })
    fireEvent.change(screen.getByLabelText('パスワード'), {
      target: { value: 'incorrect-password' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'ログイン' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'ログインできませんでした。入力内容をご確認ください。',
    )
    expect(screen.queryByText(/provider trace/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ケースを開始' })).toBeEnabled()
  })
})

const CHECKPOINT_ID = '11111111-1111-4111-8111-111111111111'

function firstRemoteProgress(
  scenarioOrRevision: Scenario | number = rookieSurvivalScenario,
  revision = 2,
): Extract<CareerGameProgressResponse, { kind: 'progress' }> {
  const scenario = typeof scenarioOrRevision === 'number' ? rookieSurvivalScenario : scenarioOrRevision
  const currentRevision = typeof scenarioOrRevision === 'number' ? scenarioOrRevision : revision
  const state = createInitialState(scenario)
  const firstScene = scenario.scenes.find((scene) => scene.id === state.currentSceneId)
  if (!firstScene || firstScene.kind !== 'decision') throw new Error('expected decision')
  const choice = firstScene.choices[0]!
  const result = applyChoice(scenario, state, {
    scenarioId: scenario.id,
    contentVersion: scenario.contentVersion,
    sceneId: firstScene.id,
    choiceId: choice.id,
  })
  if (result.kind !== 'advanced') throw new Error(result.kind)
  return {
    kind: 'progress',
    scenarioId: scenario.id,
    contentVersion: scenario.contentVersion,
    checkpointId: CHECKPOINT_ID,
    revision: currentRevision,
    snapshot: { state: result.state, pendingOutcomeId: result.outcome.id },
  }
}

function completedRemoteProgress(
  revision = 9,
): Extract<CareerGameProgressResponse, { kind: 'progress' }> {
  let state = createInitialState(rookieSurvivalScenario)
  for (let index = 0; index < 5; index += 1) {
    const scene = rookieSurvivalScenario.scenes.find(
      (candidate) => candidate.id === state.currentSceneId,
    )
    if (!scene || scene.kind !== 'decision') throw new Error('expected decision')
    const choice = scene.choices[0]!
    const result = applyChoice(rookieSurvivalScenario, state, {
      scenarioId: rookieSurvivalScenario.id,
      contentVersion: rookieSurvivalScenario.contentVersion,
      sceneId: scene.id,
      choiceId: choice.id,
    })
    if (result.kind !== 'advanced' && result.kind !== 'completed') throw new Error(result.kind)
    state = result.state
  }
  return {
    kind: 'progress',
    scenarioId: rookieSurvivalScenario.id,
    contentVersion: 1,
    checkpointId: CHECKPOINT_ID,
    revision,
    snapshot: { state },
  }
}

describe('authenticated Career Game progress', () => {
  const signedIn = { id: 'shared-user', email: 'shared@example.com' }

  beforeEach(() => {
    window.localStorage.clear()
  })

  it('moves an accepted terminal-start remote case directly to completion', async () => {
    const state = createInitialState(terminalStartScenario)
    expect(state.status).toBe('completed')
    const repository = createRepository({
      start: vi.fn().mockResolvedValue({
        kind: 'progress',
        scenarioId: terminalStartScenario.id,
        contentVersion: terminalStartScenario.contentVersion,
        checkpointId: CHECKPOINT_ID,
        revision: 1,
        snapshot: { state },
      }),
    })
    const { analytics, track } = createAnalytics()
    renderGame(signedIn, repository, analytics, false, terminalStartScenario)

    expect(
      await screen.findByRole('heading', { name: '開始時点で完了するケース' }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(track.mock.calls.map(([event]) => event)).toEqual([
        { event: 'case_viewed', scenarioId: 'terminal-start' },
      ])
    })
    await startCase()

    const completion = await screen.findByRole('heading', { level: 1, name: 'ケース完了' })
    await waitFor(() => expect(completion).toHaveFocus())
    expect(screen.getByText('ケースを開始し、完了画面を表示しました。')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'ケース進行' })).not.toBeInTheDocument()
    expect(repository.start).toHaveBeenCalledWith('terminal-start', 1)
    expect(repository.acknowledge).not.toHaveBeenCalled()
    expect(loadGameSession(terminalStartScenario, window.localStorage)).toBeNull()
    expect(window.localStorage).toHaveLength(0)
    expect(track.mock.calls.map(([event]) => event)).toEqual([
      { event: 'case_viewed', scenarioId: 'terminal-start' },
      { event: 'case_started', scenarioId: 'terminal-start' },
    ])
  })

  it('announces only the completed authenticated path when a branch skips a decision', async () => {
    const initial = createInitialState(branchingScenario)
    const decision = branchingScenario.scenes.find(
      (scene) => scene.id === initial.currentSceneId,
    )
    if (!decision || decision.kind !== 'decision') throw new Error('expected decision')
    const result = applyChoice(branchingScenario, initial, {
      scenarioId: branchingScenario.id,
      contentVersion: branchingScenario.contentVersion,
      sceneId: decision.id,
      choiceId: decision.choices[0]!.id,
    })
    if (result.kind !== 'completed') throw new Error('expected completion')
    expect(branchingScenario.scenes.filter((scene) => scene.kind === 'decision')).toHaveLength(2)
    expect(result.state.history).toHaveLength(1)
    const completedProgress = {
      kind: 'progress' as const,
      scenarioId: branchingScenario.id,
      contentVersion: branchingScenario.contentVersion,
      checkpointId: CHECKPOINT_ID,
      revision: 3,
      snapshot: { state: result.state },
    }
    const repository = createRepository({
      load: vi.fn().mockResolvedValue({
        ...completedProgress,
        revision: 2,
        snapshot: { state: result.state, pendingOutcomeId: result.outcome.id },
      }),
      acknowledge: vi.fn().mockResolvedValue(completedProgress),
    })

    renderGame(signedIn, repository, undefined, false, branchingScenario)
    fireEvent.click(await screen.findByRole('button', { name: '結果を見る' }))

    expect(await screen.findByText('1場面を完了しました。')).toBeInTheDocument()
    expectCompletedBranchPath()
  })

  it('uses an empty remote account without importing or changing a guest checkpoint', async () => {
    const guestState = createInitialState(rookieSurvivalScenario)
    saveGameSession(rookieSurvivalScenario, { state: guestState }, window.localStorage)
    const storageKey = 'business-japanese-hub.career-game.rookie-survival@1'
    const before = window.localStorage.getItem(storageKey)
    const repository = createRepository()

    renderGame(signedIn, repository)

    expect(await screen.findByRole('heading', { name: '新人社員生存戦' })).toBeInTheDocument()
    expect(repository.load).toHaveBeenCalledWith('rookie-survival', 1)
    expect(window.localStorage.getItem(storageKey)).toBe(before)
    expect(screen.getByText('進行は共通アカウントに保存されます')).toBeInTheDocument()
  })

  it('swaps between untouched guest and remote sources on sign-in and sign-out', async () => {
    const repository = createRepository()
    const { authClient } = renderGame(null, repository)
    await startCase()
    expect(screen.getByRole('heading', { name: '配属初日の挨拶' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '共通アカウントでログイン' }))
    fireEvent.change(screen.getByLabelText('メールアドレス'), {
      target: { value: 'shared@example.com' },
    })
    fireEvent.change(screen.getByLabelText('パスワード'), {
      target: { value: 'correct-password' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'ログイン' }))

    expect(await screen.findByRole('heading', { name: '新人社員生存戦' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'ログアウト' }))
    expect(await screen.findByRole('heading', { name: '配属初日の挨拶' })).toBeInTheDocument()
    expect(authClient.signOut).toHaveBeenCalledOnce()
  })

  it.each(careerGameScenarios)(
    'restores pending remote feedback and links to the stable Library resolver for %s',
    async (scenario) => {
      const response = firstRemoteProgress(scenario)
      const repository = createRepository({ load: vi.fn().mockResolvedValue(response) })
      const { analytics, track } = createAnalytics()
      renderGame(signedIn, repository, analytics, false, scenario)

      expect(await screen.findByRole('heading', { name: '判断の結果' })).toBeInTheDocument()
      const pendingOutcome = scenario.outcomes.find(
        (outcome) => outcome.id === response.snapshot.pendingOutcomeId,
      )
      const libraryLink = pendingOutcome?.libraryLinks?.[0]
      if (!libraryLink) throw new Error(`expected a Library link for ${scenario.id}`)
      expect(screen.getByRole('link', { name: '関連教材を読む' })).toHaveAttribute(
        'href',
        libraryLinkHref(libraryLink, undefined),
      )
      expect(repository.load).toHaveBeenCalledWith(scenario.id, scenario.contentVersion)
      await waitFor(() => {
        expect(track.mock.calls.map(([event]) => event)).toEqual([
          { event: 'case_viewed', scenarioId: scenario.id },
        ])
      })
    },
  )

  it('never writes authenticated actions to guest local storage', async () => {
    const initial = createInitialState(rookieSurvivalScenario)
    const started: CareerGameProgressResponse = {
      kind: 'progress',
      scenarioId: rookieSurvivalScenario.id,
      contentVersion: rookieSurvivalScenario.contentVersion,
      checkpointId: CHECKPOINT_ID,
      revision: 1,
      snapshot: { state: initial },
    }
    const repository = createRepository({ start: vi.fn().mockResolvedValue(started) })
    const { analytics, track } = createAnalytics()
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem')
    renderGame(signedIn, repository, analytics)

    await startCase()

    expect(await screen.findByRole('heading', { name: '配属初日の挨拶' })).toBeInTheDocument()
    expect(setItem).not.toHaveBeenCalled()
    expect(removeItem).not.toHaveBeenCalled()
    expect(
      track.mock.calls.filter(([event]) => event.event === 'case_started'),
    ).toEqual([[{ event: 'case_started', scenarioId: 'rookie-survival' }]])
    setItem.mockRestore()
    removeItem.mockRestore()
  })

  it('shows a deterministic reset surface for mismatched remote progress', async () => {
    const repository = createRepository({
      load: vi.fn().mockResolvedValue({
        kind: 'reset-required',
        reason: 'content-version-mismatch',
        currentVersion: 1,
        storedVersion: 2,
        checkpointId: CHECKPOINT_ID,
        revision: 7,
      }),
    })
    renderGame(signedIn, repository, undefined, false, rookieSurvivalScenario, careerGameScenarios)

    expect(await screen.findByRole('heading', { name: '進行をリセットしてください' })).toBeInTheDocument()
    expect(screen.getByText(/ケース内容が更新されたため/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '保存済み進行をリセット' })).toBeEnabled()
    expect(screen.getByRole('heading', { name: 'ケースを選ぶ' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /取引先との一手/ })).toBeInTheDocument()
  })

  it('keeps reset-required state when reset fails and permits retry', async () => {
    const reset = vi.fn().mockRejectedValue(new Error('private trace'))
    const repository = createRepository({
      load: vi.fn().mockResolvedValue({
        kind: 'reset-required',
        reason: 'invalid-persisted-progress',
        currentVersion: 1,
        storedVersion: 1,
        checkpointId: CHECKPOINT_ID,
        revision: 7,
      }),
      reset,
    })
    renderGame(signedIn, repository)
    fireEvent.click(await screen.findByRole('button', { name: '保存済み進行をリセット' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '進行を同期できませんでした。もう一度お試しください。',
    )
    expect(screen.getByRole('heading', { name: '進行をリセットしてください' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '保存済み進行をリセット' })).toBeEnabled()
    expect(reset).toHaveBeenCalledWith('rookie-survival', 1, 1, CHECKPOINT_ID, 7)
  })

  it.each(careerGameScenarios)(
    'leaves reset mode after a CAS conflict loads a replacement checkpoint for %s',
    async (scenario) => {
      const replacementCheckpointId = '22222222-2222-4222-8222-222222222222'
      const replacement = {
        ...firstRemoteProgress(scenario, 1),
        checkpointId: replacementCheckpointId,
      }
      const load = vi
        .fn()
        .mockResolvedValueOnce({
          kind: 'reset-required',
          reason: 'invalid-persisted-progress',
          currentVersion: scenario.contentVersion,
          storedVersion: scenario.contentVersion,
          checkpointId: CHECKPOINT_ID,
          revision: 7,
        } satisfies CareerGameProgressResponse)
        .mockResolvedValueOnce(replacement)
      const reset = vi.fn().mockResolvedValue({ kind: 'conflict' })
      renderGame(signedIn, createRepository({ load, reset }), undefined, false, scenario)

      fireEvent.click(await screen.findByRole('button', { name: '保存済み進行をリセット' }))

      expect(await screen.findByRole('heading', { name: '判断の結果' })).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: '進行をリセットしてください' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: '保存済み進行をリセット' })).not.toBeInTheDocument()
      expect(reset).toHaveBeenCalledTimes(1)
      expect(reset).toHaveBeenCalledWith(
        scenario.id,
        scenario.contentVersion,
        scenario.contentVersion,
        CHECKPOINT_ID,
        7,
      )
      expect(load).toHaveBeenCalledTimes(2)
    },
  )

  it('uses the loaded progress checkpoint identity for a successful replay reset', async () => {
    const reset = vi.fn().mockResolvedValue({ kind: 'none' })
    const { analytics, track } = createAnalytics()
    renderGame(
      signedIn,
      createRepository({
        load: vi.fn().mockResolvedValue(completedRemoteProgress(9)),
        reset,
      }),
      analytics,
    )

    const replay = await screen.findByRole('button', { name: 'もう一度プレイ' })
    await waitFor(() => {
      expect(track.mock.calls.map(([event]) => event)).toEqual([
        { event: 'case_viewed', scenarioId: 'rookie-survival' },
      ])
    })
    fireEvent.click(replay)

    expect(reset).toHaveBeenCalledWith('rookie-survival', 1, 1, CHECKPOINT_ID, 9)
    expect(await screen.findByRole('heading', { name: '新人社員生存戦' })).toBeInTheDocument()
    expect(track.mock.calls.map(([event]) => event)).toEqual([
      { event: 'case_viewed', scenarioId: 'rookie-survival' },
      { event: 'case_replayed', scenarioId: 'rookie-survival' },
    ])
  })

  it('offers load retry without falling back to guest state', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('private trace'))
      .mockResolvedValueOnce({ kind: 'none' })
    const { analytics, track } = createAnalytics()
    saveGameSession(
      rookieSurvivalScenario,
      { state: createInitialState(rookieSurvivalScenario) },
      window.localStorage,
    )
    renderGame(
      signedIn,
      createRepository({ load }),
      analytics,
      false,
      rookieSurvivalScenario,
      careerGameScenarios,
    )

    expect(await screen.findByRole('heading', { name: '進行を読み込めませんでした' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '配属初日の挨拶' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'ケースを選ぶ' })).toBeInTheDocument()
    expect(track.mock.calls.some(([event]) => event.event === 'case_viewed')).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: '再読み込み' }))
    expect(await screen.findByRole('heading', { name: '新人社員生存戦' })).toBeInTheDocument()
    expect(load).toHaveBeenCalledTimes(2)
    await waitFor(() => {
      expect(
        track.mock.calls.filter(([event]) => event.event === 'case_viewed'),
      ).toEqual([[{ event: 'case_viewed', scenarioId: 'rookie-survival' }]])
    })
  })

  it('keeps the current safe model and shows a generic retryable action error', async () => {
    const repository = createRepository({
      start: vi.fn().mockRejectedValue(new Error('private backend trace')),
    })
    const { analytics, track } = createAnalytics()
    renderGame(signedIn, repository, analytics)
    await startCase()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '進行を同期できませんでした。もう一度お試しください。',
    )
    expect(screen.queryByText(/private backend/)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '新人社員生存戦' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ケースを開始' })).toBeEnabled()
    await waitFor(() => {
      expect(track.mock.calls.map(([event]) => event)).toEqual([
        { event: 'case_viewed', scenarioId: 'rookie-survival' },
      ])
    })
  })

  it('ignores a late authenticated load after signing out', async () => {
    let resolveLoad: (value: CareerGameProgressResponse) => void = () => {}
    const load = vi.fn().mockImplementation(
      () => new Promise<CareerGameProgressResponse>((resolve) => { resolveLoad = resolve }),
    )
    const { authClient } = renderGame(signedIn, createRepository({ load }))
    expect(await screen.findByText('shared@example.com')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'ログアウト' }))
    expect(await screen.findByRole('heading', { name: '新人社員生存戦' })).toBeInTheDocument()

    await act(async () => resolveLoad(firstRemoteProgress()))

    expect(authClient.signOut).toHaveBeenCalledOnce()
    expect(screen.getByRole('heading', { name: '新人社員生存戦' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '判断の結果' })).not.toBeInTheDocument()
  })

  it('serializes rapid authenticated choices against one revision', async () => {
    const initial = createInitialState(rookieSurvivalScenario)
    let resolveChoose: (value: CareerGameProgressResponse) => void = () => {}
    const choose = vi.fn().mockImplementation(
      () => new Promise<CareerGameProgressResponse>((resolve) => { resolveChoose = resolve }),
    )
    const repository = createRepository({
      load: vi.fn().mockResolvedValue({
        kind: 'progress',
        scenarioId: rookieSurvivalScenario.id,
        contentVersion: 1,
        checkpointId: CHECKPOINT_ID,
        revision: 4,
        snapshot: { state: initial },
      }),
      choose,
    })
    const { analytics, track } = createAnalytics()
    renderGame(signedIn, repository, analytics)
    const choice = within(await screen.findByRole('group', { name: 'あなたの判断' }))
      .getAllByRole('button')[0]!

    fireEvent.click(choice)
    fireEvent.click(choice)

    expect(choose).toHaveBeenCalledOnce()
    expect(choose).toHaveBeenCalledWith(
      'rookie-survival',
      1,
      'file-one-greeting',
      'greeting-concise-choice',
      CHECKPOINT_ID,
      4,
    )
    await act(async () => resolveChoose(firstRemoteProgress(5)))
    expect(await screen.findByRole('heading', { name: '判断の結果' })).toBeInTheDocument()
    expect(
      track.mock.calls.filter(([event]) => event.event === 'case_outcome'),
    ).toEqual([
      [
        {
          event: 'case_outcome',
          scenarioId: 'rookie-survival',
          outcomeCategory: 'strong',
        },
      ],
    ])
  })

  it('does not count a failed authenticated choice as an outcome', async () => {
    const initial = createInitialState(rookieSurvivalScenario)
    const repository = createRepository({
      load: vi.fn().mockResolvedValue({
        kind: 'progress',
        scenarioId: rookieSurvivalScenario.id,
        contentVersion: 1,
        checkpointId: CHECKPOINT_ID,
        revision: 4,
        snapshot: { state: initial },
      }),
      choose: vi.fn().mockRejectedValue(new Error('private backend trace')),
    })
    const { analytics, track } = createAnalytics()
    renderGame(signedIn, repository, analytics)
    const choice = within(await screen.findByRole('group', { name: 'あなたの判断' }))
      .getAllByRole('button')[0]!

    fireEvent.click(choice)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '進行を同期できませんでした。もう一度お試しください。',
    )
    expect(track.mock.calls.some(([event]) => event.event === 'case_outcome')).toBe(false)
  })

  it('shows a non-destructive update surface for a newer server and never offers reset', async () => {
    const reset = vi.fn()
    const repository = createRepository({
      load: vi.fn().mockResolvedValue({
        kind: 'client-update-required',
        currentVersion: 2,
      }),
      reset,
    })

    renderGame(signedIn, repository)

    expect(await screen.findByRole('heading', { name: 'アプリを更新してください' })).toBeInTheDocument()
    expect(screen.getByText(/サーバー上の最新版は v2/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ページを再読み込み' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: '保存済み進行をリセット' })).not.toBeInTheDocument()
    expect(reset).not.toHaveBeenCalled()
  })

  it('stops on a client update response during play without resetting the checkpoint', async () => {
    const initial = createInitialState(rookieSurvivalScenario)
    const reset = vi.fn()
    const choose = vi.fn().mockResolvedValue({
      kind: 'client-update-required',
      currentVersion: 2,
    })
    renderGame(
      signedIn,
      createRepository({
        load: vi.fn().mockResolvedValue({
          kind: 'progress',
          scenarioId: rookieSurvivalScenario.id,
          contentVersion: 1,
          checkpointId: CHECKPOINT_ID,
          revision: 4,
          snapshot: { state: initial },
        }),
        choose,
        reset,
      }),
    )
    const choice = within(await screen.findByRole('group', { name: 'あなたの判断' }))
      .getAllByRole('button')[0]!

    fireEvent.click(choice)

    expect(await screen.findByRole('heading', { name: 'アプリを更新してください' })).toBeInTheDocument()
    expect(reset).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: '保存済み進行をリセット' })).not.toBeInTheDocument()
  })

  it.each([
    {
      label: 'mismatched progress',
      response: {
        ...firstRemoteProgress(),
        contentVersion: 2,
      } satisfies CareerGameProgressResponse,
    },
    {
      label: 'mismatched reset requirement',
      response: {
        kind: 'reset-required',
        reason: 'content-version-mismatch',
        currentVersion: 2,
        storedVersion: 1,
        checkpointId: CHECKPOINT_ID,
        revision: 8,
      } satisfies CareerGameProgressResponse,
    },
  ])('treats $label as client/server skew without deleting progress', async ({ response }) => {
    const reset = vi.fn()
    renderGame(
      signedIn,
      createRepository({ load: vi.fn().mockResolvedValue(response), reset }),
    )

    expect(await screen.findByRole('heading', { name: 'アプリを更新してください' })).toBeInTheDocument()
    expect(screen.getByText(/サーバー上の最新版は v2/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '保存済み進行をリセット' })).not.toBeInTheDocument()
    expect(reset).not.toHaveBeenCalled()
  })
})
