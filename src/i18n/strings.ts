import { enLearningUi, jaLearningUi, zhTWLearningUi, type LearningUiStrings } from './learningUi'
/**
 * i18n — typed, framework-free string module.
 * ---------------------------------------------------------------------
 * All user-facing UI strings live here, keyed by locale (default `ja`).
 * The `AppStrings` interface is the source of truth: every locale must
 * implement it fully, so a missing translation is a compile error.
 *
 * Deliberately dependency-free. If the product later needs real
 * internationalization (pluralization, ICU, RTL, lazy loading), this
 * module is the single seam to swap for a framework — components only
 * ever consume strings through `useStrings` / `getStrings`.
 */

import { useMemo, useSyncExternalStore } from 'react'
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, LAUNCHED_LOCALES, resolveLaunchedLocale, type Locale } from './locales'

export { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from './locales'

export interface AppStrings {
  learningUi: LearningUiStrings & {
    webWhatIsAskedLabel: string
    webSolutionLabel: string
    webExplanationLabel: string
  }
  /** Item counts and the way back in catalog category filters. */
  catalogFilter: { count: (items: number) => string; showAll: string }
  reading: {
    eyebrow: string
    title: string
    lead: string
    categoryLabel: string
    allCategories: string
    categories: Record<'business-news' | 'company-ir' | 'industry-report' | 'government-report' | 'business-document', string>
    emptyCategory: string
    emptyCatalog: string
    noteLabel: (note: number) => string
    plusUnavailableTitle: string
    plusUnavailableBody: string
    related: string
    source: string
    sourceDate: string
    publishedOn: string
    japaneseMaterial: string
    explanation: string
    vocabulary: string
    logic: string
    businessContext: string
    davidCommentary: string
    booksTitle: string
    booksBody: string
    browseBooks: string
    openReader: string
    openArticle: string
    free: string
    plus: string
    sampleLabel: string
    notDated: string
    backToRead: string
    unavailable: string
    saveLabel: string
    saveSignIn: string
    savePlusRequired: string
    saveCheckingMembership: string
    saveLoading: string
    saveReady: string
    saveSaved: string
    saveStale: string
    saveUnavailable: string
    saveRetry: string
    saveAction: string
    removeSave: string
    saveCurrentVersion: string
    saveWorking: string
  }
  workplaceLearn: {
    categories: Record<'workplace-communication' | 'thinking-problem-solving' | 'documents-data' | 'meetings-projects' | 'workplace-vocabulary', string>
    title: string; lead: string; categoryKicker: string; categoryTitle: string; allCategories: string
    filterLabel: string; emptyCategory: string; emptyCatalog: string; lessonLabel: string; vocabularyLabel: string; openItem: string
    vocabularyIndexLink: string; vocabularyIndexTitle: string; vocabularyIndexLead: string; backToLearn: string
    backToVocabulary: string; legacyLinkPrefix: string; situation: string; meaning: string; objective: string
    whatToDo: string; whatToSay: string; examples: string; caution: string; relatedVocabulary: string; takeaway: string
    termLabel: string; reading: string; meaningLabel: string; nuance: string; usage: string; register: string; relationship: string
    example: string; related: string; relatedUnavailable: string; sampleNote: string; loading: string; unavailable: string; vocabularyEmpty: string
    selfPracticeTitle: string; selfPracticePrompt: string; selfPracticeLabel: string; selfPracticeNoSave: string
    saveLabel: string; saveSignedOut: string; saveCheckingMembership: string; saveNonMember: string; saveMembershipUnavailable: string
    saveContentLoading: string; saveLoading: string; saveReady: string; saveSaved: string; saveStale: string; saveConflict: string; saveUnavailable: string
    saveAction: string; removeSave: string; saveWorking: string; saveRetry: string
  }
  app: {
    name: string
    tagline: string
  }
  nav: {
    main: string
    home: string
    library: string
    plus: string
    plusName: string
    skipToContent: string
    closeMenu: string
    about: string
    brandHome: string
    more: string
    experienceSiteHint: string
    footer: string
  }
  language: {
    label: string
    options: Record<Locale, string>
  }
  appearance: {
    label: string
    system: string
    light: string
    dark: string
    readFailed: string
    invalidStored: string
    writeFailed: string
  }
  storefront: {
    catalog: string
    bookLabel: string
    viewDetails: string
    featured: string
    free: string
    owned: string
    practiceKicker: string
    practiceTitle: string
    practiceLead: string
    playCase: string
  }
  home: {
    title: string
    lead: string
    hero: {
      badge: string
      headline: {
        opening: string
        examJapanese: string
        afterExam: string
        beforeWorkplace: string
        workplaceJapanese: string[]
        ending: string
      }
      support: string
      trySpiSample: string
      sampleSupport: string
      aboutPlus: string
    }
    specimen: {
      label: string
      explanation: string
      source: string
    }
    demo: {
      badge: string
      tabs: [string, string, string]
      readingTag: string
      readingHint: string
      readingGlosses: {
        kakae: { term: string; reading: string; usage: string; others: string }
        mottomo: { term: string; reading: string; usage: string; others: string }
      }
      readingCta: string
      spiTag: string
      spiPromptJa: string
      spiChoices: Array<{ label: string; textJa: string; correct: boolean }>
      spiCorrectLabel: string
      spiIncorrectLabel: string
      spiExplanation: string
      spiCta: string
    }
    pains: {
      eyebrow: string
      title: string
      items: Array<{ tag: string; quote: string; solution: string }>
    }
    journey: {
      title: string
      lead: string
      contentLabel: string
      /** The five career stages, in order (docs/product-contract.md §2). */
      stages: [string, string, string, string, string]
      allStages: string
      filters: {
        all: string
        jobhunt: string
        workplace: string
        pro: string
      }
      contents: Record<'learn' | 'read' | 'practice' | 'my-learning' | 'experience', { title: string; summary: string }>
    }
    record: {
      title: string
      lead: string
      panelLabel: string
      sampleNotice: string
      panelBody: string
      steps: Array<{ name: string; prompt: string }>
      panelNote: string
    }
    comparePlus: string
    faq: {
      eyebrow: string
      title: string
      items: Array<{ question: string; answer: string }>
    }
    founders: {
      lead: string
      aboutLink: string
    }
  }
  plus: {
    eyebrow: string
    headline: {
      opening: string[]
      marked: string[]
      ending: string[]
    }
    lead: string
    startFree: string
    priceLabel: string
    priceAmount: string
    pricePeriod: string
    priceDisclosure: string
    priceStatus: { closed: string; open: string }
    availabilityTitle: string
    availabilityBody: string
    checkout: {
      openTitle: string
      openBody: string
      consent: string
      cta: string
      starting: string
      signInPrompt: string
      alreadyMember: string
      subscriptionOpen: string
      closed: string
      failed: string
      returnedTitle: string
      returnedBody: string
    }
    launchNotice: {
      title: string
      body: string
      signIn: string
      register: string
      withdraw: string
      busy: string
      registered: string
      failed: string
    }
    cancel: {
      title: string
      body: string
      cta: string
      confirm: string
      confirmCta: string
      back: string
      busy: string
      doneUntil: string
      done: string
      noSubscription: string
      lapsedNote: string
      statusUnavailable: string
      retry: string
      failed: string
    }
    audienceTitle: string
    audienceBody: string
    journeyTitle: string
    journeySteps: string[]
    valueTitle: string
    freeTitle: string
    freeBody: string
    plusTitle: string
    plusBody: string
    learningSystemTitle: string
    learningSystemBody: string
    questions: Array<{ question: string; title: string; body: string }>
    surfacesTitle: string
    surfaces: Array<{ title: string; body: string }>
    accessTitle: string
    accessBody: string
    previewTitle: string
    previewBody: string
    freeLabel: string
    plusLabel: string
    freeAction: string
    memberAction: string
    states: {
      publicTitle: string
      publicBody: string
      checkingTitle: string
      checkingBody: string
      signedOutTitle: string
      signedOutBody: string
      nonMemberTitle: string
      nonMemberBody: string
      activeMemberTitle: string
      activeMemberBody: string
      unavailableTitle: string
      unavailableBody: string
      retry: string
    }
  }
  learningModes: {
    navigationLabel: string
    serviceLabel: string
    serviceTitle: string
    continueTitle: string
    modes: {
      learn: {
        title: string
        summary: string
        lead: string
      }
      read: {
        title: string
        summary: string
        lead: string
      }
      practice: {
        title: string
        summary: string
        lead: string
      }
      'my-learning': {
        title: string
        summary: string
        lead: string
      }
      experience: {
        title: string
        summary: string
        lead: string
      }
    }
    read: {
      capabilityTitle: string
      capabilityLead: string
      browseLibrary: string
    }
    experience: {
      capabilityTitle: string
      capabilityLead: string
      openCareerGame: string
    }
  }
  library: {
    title: string
    signedOut: string
    empty: string
    browseBooks: string
    continueReading: string
    allOwned: string
    lastRead: string
    loading: string
    loadFailed: string
    retry: string
  }
  libraryLink: {
    title: string
    message: string
  }
  book: {
    title: string
    lead: string
    notFound: string
    about: string
    audience: string
    prerequisite: string
    authors: string
    publicationDetails: string
    editionLabel: string
    released: string
    language: string
    purchase: string
    preview: string
    seeContents: string
    pending: string
    purchaseUnavailable: string
    noLongerOffered: string
    browseFreeReading: string
    ownedLabel: string
    freeReadingNote: string
  }
  reader: {
    backToBook: string
    backToLibrary: string
    bookNotFound: string
    chapterNotFound: string
    tableOfContents: string
    settings: string
    revealChrome: string
    close: string
    skipToChapterBody: string
    chapterNav: string
    previousChapter: string
    nextChapter: string
    readFromStart: string
    continueReading: string
    progressLabel: string
    chapterLabel: (order: number) => string
    fontSize: string
    theme: string
    font: string
    fontSerif: string
    fontSans: string
    themeLight: string
    themeSepia: string
    themeDark: string
    fontSizeSmall: string
    fontSizeStandard: string
    fontSizeLarge: string
    fontSizeXLarge: string
    vocab: string
    meaning: string
    reading: string
    partOfSpeech: string
    example: string
    expressionExample: string
    dialogue: string
    calloutNote: string
    calloutTip: string
    calloutWarning: string
    calloutInfo: string
    caseStudy: string
    doLabel: string
    dontLabel: string
    exercise: string
    hint: string
    showAnswer: string
    hideAnswer: string
    answer: string
    explanation: string
    authorNote: string
    outcome: string
    question: string
  }
  readerGate: {
    beyondPreview: string
    locked: string
    previewNote: string
    backToBook: string
  }
  notFound: {
    title: string
    message: string
    backHome: string
  }
  footer: {
    note: string
  }
  legal: {
    title: string
    lead: string
    documentsLabel: string
    documentNotFound: string
    backToIndex: string
    draftNotice: string
    versionLabel: string
    statusLabel: string
    statusDraft: string
    statusReview: string
    statusLive: string
    revisedLabel: string
    footerLabel: string
    sellerDisclosureLabel: string
    sellerDisclosurePending: string
    legalLanguageFallback: string
  }
  checkout: {
    consentTitle: string
    waiverNoticeLabel: string
    consentLabel: string
    consentRequiredHint: string
    confirmPurchase: string
    cancel: string
    jurisdictionTitle: string
    jurisdictionNote: string
    jurisdictionTW: string
    jurisdictionJP: string
  }
  auth: {
    account: string
    signIn: string
    createAccount: string
    signOut: string
    email: string
    password: string
    submitSignIn: string
    submitSignUp: string
    cancel: string
    switchToSignIn: string
    switchToSignUp: string
    failure: string
    rateLimited: string
    alreadyRegistered: string
    invalidCredentials: string
    emailNotConfirmed: string
    confirmationSent: string
    authRequired: string
    loading: string
  }
  purchaseResult: {
    title: string
    missingOrder: string
    pending: string
    stillProcessing: string
    succeededTitle: string
    succeededMessage: string
    refundedTitle: string
    refundedMessage: string
    failedTitle: string
    failedMessage: string
    cancelledTitle: string
    cancelledMessage: string
    receiptLabel: string
    orderNumber: string
    bookTitleLabel: string
    amountLabel: string
    paymentMethodLabel: string
    deliveryMethodLabel: string
    deliveryLibrary: string
    deliveryRevoked: string
    refundPolicyLabel: string
    refundPolicySummary: string
    refundPolicyLink: string
    supportLabel: string
    notAvailable: string
    statusLabel: string
    statusSucceeded: string
    statusRefunded: string
    taxInclusive: string
    goToLibrary: string
    backToBook: string
  }
}

const ja: AppStrings = {
  learningUi: {
    ...jaLearningUi,
    webWhatIsAskedLabel: '題意',
    webSolutionLabel: '解き方',
    webExplanationLabel: '解説',
  },
  catalogFilter: { count: (items: number) => `${items}件`, showAll: 'すべて表示する' },
  reading: {
    eyebrow: 'ビジネス資料を読む', title: '日本のビジネス資料を、文脈とともに読む',
    lead: '日本語の資料を起点に、語彙・論点・仕事の背景を読み解きます。',
    categoryLabel: '資料の種類', allCategories: 'すべて',
    categories: { 'business-news': 'ビジネスニュース', 'company-ir': '企業・IR', 'industry-report': '業界レポート', 'government-report': '政府資料', 'business-document': 'ビジネス文書' },
    emptyCategory: 'この分類の記事はまだ公開されていません。', emptyCatalog: '公開中の記事はまだありません。',
    noteLabel: (note: number) => `注${note}`,
    plusUnavailableTitle: 'Plus の記事', plusUnavailableBody: 'Plus の記事は現在公開されていません。公開後、会員状態をサーバーで確認して配信します。',
    related: '次に学ぶ', source: '出典', sourceDate: '出典資料の日付', publishedOn: '記事公開日', japaneseMaterial: '日本語資料',
    explanation: '読み解き', vocabulary: '語彙', logic: '論点の流れ', businessContext: 'ビジネスの背景',
    davidCommentary: 'David の視点', booksTitle: '書籍と長文を読む',
    booksBody: '長いテーマを順に読み進めたい方は、書籍をご利用ください。',
    browseBooks: 'マイライブラリ', openReader: '本文を読む', openArticle: '記事を読む', free: '無料', plus: 'Plus',
    sampleLabel: 'オリジナル教材サンプル', notDated: '公開日なし',
    backToRead: '記事一覧へ戻る', unavailable: '記事を読み込めませんでした。時間をおいて再度お試しください。',
    saveLabel: '保存した記事', saveSignIn: '保存するにはログインしてください。', savePlusRequired: '記事の保存は Plus 会員向けです。',
    saveCheckingMembership: '会員状態を確認しています。', saveLoading: '保存状態を確認しています。', saveReady: 'この記事を保存できます。',
    saveSaved: 'この記事を保存しました。', saveStale: '保存した版は現在公開されていません。', saveUnavailable: '保存状態を確認できません。',
    saveRetry: '再試行', saveAction: 'この記事を保存', removeSave: '保存を解除', saveCurrentVersion: '現在の版を保存', saveWorking: '処理中…',
  },
  workplaceLearn: {
    title: '日本の職場で実践する', lead: '日本で働く場面を手がかりに、何を伝えるか、どう表現するかを学びます。',
    categories: { 'workplace-communication': '職場コミュニケーション', 'thinking-problem-solving': '思考と問題解決', 'documents-data': '文書・資料作成', 'meetings-projects': '会議とプロジェクト', 'workplace-vocabulary': '日本の職場語彙' },
    categoryKicker: 'テーマから探す', categoryTitle: '職場のテーマ', allCategories: 'すべて', filterLabel: 'カテゴリーで絞り込む', emptyCategory: 'このテーマの教材は準備中です。', emptyCatalog: '公開中の教材はまだありません。',
    lessonLabel: '職場の場面', vocabularyLabel: '職場語彙', openItem: '内容を読む', vocabularyIndexLink: '語彙一覧', vocabularyIndexTitle: '日本職場の語彙', vocabularyIndexLead: '語の意味に加えて、職場での使い方や注意点を確認します。',
    backToLearn: '学ぶへ戻る', backToVocabulary: '職場語彙へ戻る', legacyLinkPrefix: 'その他の学習教材：', situation: '場面', meaning: 'この場面での意味', objective: '学習目標', whatToDo: 'どう動くか', whatToSay: 'どう伝えるか', examples: '例文', caution: '表現と関係性への留意', relatedVocabulary: '関連語彙', takeaway: '次の場面に活かす',
    termLabel: '語', reading: '読み方', meaningLabel: '意味', nuance: '職場でのニュアンス', usage: '使用場面', register: '語域', relationship: '相手との関係', example: '例文', related: '関連する教材', relatedUnavailable: 'この教材は現在利用できません。', sampleNote: '架空のオリジナル教材例です。すべての会社や職場での使い方を示すものではありません。',
    loading: '教材を読み込んでいます。', unavailable: '現在、教材を読み込めません。時間をおいて再度お試しください。', vocabularyEmpty: '公開中の職場語彙はありません。',
    selfPracticeTitle: '自分で言い換える', selfPracticePrompt: '例文を自分の職場で起こりそうな場面に置き換え、伝える事実、次の行動、相手に合った語調を選んで書き直してみましょう。', selfPracticeLabel: '自分の表現を書いてみる', selfPracticeNoSave: 'ここで入力した内容は保存も採点もされません。',
    saveLabel: '学習記録に保存', saveSignedOut: '教材を保存するにはログインしてください。保存内容は Plus 会員のみ利用できます。',
    saveCheckingMembership: 'Plus 会員状態を確認しています。', saveNonMember: '教材の保存には Plus 会員資格が必要です。',
    saveMembershipUnavailable: '会員状態を確認できません。', saveContentLoading: '教材を読み込んでいます。', saveLoading: '保存状態を確認しています。',
    saveReady: 'この教材を学習記録に保存できます。', saveSaved: '学習記録に保存しました。この保存は完了や習熟を示すものではありません。',
    saveStale: '保存した教材の版は現在利用できません。保存を解除できます。', saveConflict: '今回の保存は受け付けられず、新しい保存記録は確認できませんでした。版を確認して再試行してください。', saveUnavailable: '保存状態を確認できません。',
    saveAction: '学習記録に保存', removeSave: '保存を解除', saveWorking: '処理中…', saveRetry: '再試行',
  },
  app: {
    name: 'Business Japanese Hub',
    tagline: 'ビジネス日本語を学ぶためのプラットフォーム',
  },
  nav: {
    main: 'メインナビゲーション',
    home: 'ホーム',
    library: 'マイライブラリ',
    plus: 'Plus',
    plusName: 'Business Japanese Hub Plus',
    skipToContent: '本文へスキップ',
    closeMenu: 'メニューを閉じる',
    about: 'Business Japanese Hub について',
    brandHome: 'Business Japanese Hub ホーム',
    more: 'その他',
    experienceSiteHint: 'Career Game は別サイトで開きます',
    footer: 'フッターナビゲーション',
  },
  language: {
    label: '表示言語',
    options: { ja: '日本語', 'zh-TW': '繁體中文', 'zh-CN': '简体中文', en: 'English' },
  },
  appearance: {
    label: '外観',
    system: 'システム',
    light: 'ライト',
    dark: 'ダーク',
    readFailed: '外観設定を読み込めなかったため、システム設定を使用しています。',
    invalidStored: '保存された外観設定を確認できなかったため、システム設定を使用しています。',
    writeFailed: '外観設定を保存できませんでした。このタブでは選択した外観を使用します。',
  },
  storefront: {
    catalog: 'すべての書籍',
    bookLabel: '書籍',
    viewDetails: '詳細を見る',
    featured: '注目の一冊',
    free: '無料',
    owned: '取得済み',
    practiceKicker: '実践で試す',
    practiceTitle: '読んだ知識を、職場の判断へ',
    practiceLead: 'Career Gameでは、短い職場ケースを通して判断とその結果を体験できます。',
    playCase: 'ケースをプレイ',
  },
  home: {
    title: 'Business Japanese Hub｜ビジネス日本語ハブ',
    lead: '日本求職から日本職場での成長まで、仕事で使える日本語能力を学び続けるためのサービスです。',
    hero: {
      badge: '日本語能力試験 N1 に合格し、日本で働く・働きたい方へ',
      headline: {
        opening: '「', examJapanese: '試験の日本語', afterExam: '」', beforeWorkplace: 'から「',
        workplaceJapanese: ['日本の', 'ビジネス社会で', '使う日本語'], ending: '」へ。',
      },
      support: '就職活動の Web テスト、企業資料の読解、入社後の報告や相談まで。読める日本語を、仕事で使える日本語にしていきます。',
      trySpiSample: 'SPI 無料サンプルを解く',
      sampleSupport: 'ログイン不要・日本語の解説つき',
      aboutPlus: 'Plus について',
    },
    specimen: {
      label: '例文',
      explanation: '解説',
      source: '無料で読めるサンプル教材（架空の場面）',
    },
    demo: {
      badge: 'ログイン不要・ミニ体験',
      tabs: ['職場の例文', '研報の多義文法', 'SPI 非言語'],
      readingTag: 'ビジネス読解 · N1+ 多義・使い分け体験',
      readingHint: '破線表現をクリックすると、本記事での用法と他の主な意味を比べられます。',
      readingGlosses: {
        kakae: {
          term: 'を抱えつつも、',
          reading: 'をかかえつつも',
          usage: '【本記事の用法】「〜つつも」の逆接・譲歩（下振れ要因を持ち続けながらも、なお〜）。',
          others: '【他の主な意味】①「〜つつ」単独＝同時進行 ②「〜つつある」＝変化の進行。動詞「抱える」は実務で課題・案件を背負う意味で頻出。',
        },
        mottomo: {
          term: 'もっとも、',
          reading: 'もっとも',
          usage: '【本記事の用法】接続詞「尤も」（ただし・とはいえ、通常ひらがな表記）。前文を認めたうえで本音の警戒点へ切り替えます。',
          others: '【他の主な意味】①最も（副詞：一番・最上）②尤も（名詞・形容動詞・間投詞：納得・当然／例：ごもっともです）③尤も（接続詞：ただし＝本記事）。',
        },
      },
      readingCta: 'ビジネス読解サンプルを見る',
      spiTag: 'SPI 非言語 · 割合と損益（1分チェック）',
      spiPromptJa: '原価 2,000 円の商品に 40% の利益を見込んで定価をつけ、定価の 20% 引きで販売しました。利益はいくら？',
      spiChoices: [
        { label: 'A', textJa: '240 円の利益', correct: true },
        { label: 'B', textJa: '400 円の利益', correct: false },
        { label: 'C', textJa: '利益は 0 円', correct: false },
      ],
      spiCorrectLabel: '正解です',
      spiIncorrectLabel: '解説を確認しましょう',
      spiExplanation: '定価＝2,000×1.4＝2,800円、売価＝2,800×0.8＝2,240円、利益＝240円。「40%増のあと20%引き＝20%増」と誤算させる定番問題です。',
      spiCta: 'SPI 無料サンプルをさらに解く',
    },
    pains: {
      eyebrow: 'N1 合格後にぶつかりやすい 3 つの壁',
      title: '「読めるのに、仕事で使えない」瞬間はありませんか',
      items: [
        { tag: '就活 SPI', quote: '「N1 は高得点なのに、SPI 非言語は条件の整理だけで制限時間が足りなくなる。」', solution: '「題意・整理・処理」の 3 段階に分け、どこで迷ったかを可視化します。' },
        { tag: '企業レポート・IR', quote: '「漢字は分かるのに、『もっとも、〜つつも』で筆者の本音がどこにあるか掴めない。」', solution: '日本語の原文で、多義語彙・論理構造・ビジネス文脈まで丁寧に解き明かします。' },
        { tag: '日本職場の報連相', quote: '「進捗の遅れを誠実に伝えたいのに、どう言えば信頼を損ねないか迷う。」', solution: '実務の場面に沿って、事実と次回報告の見通しをセットで伝える表現を磨きます。' },
      ],
    },
    journey: {
      title: '就職活動から入社後まで、次に学ぶことがある',
      lead: 'ひとつのキャリアの流れに沿って学べます。内定はゴールではありません。',
      contentLabel: '学び方',
      stages: ['就職準備', '選考', '入社', '職場に慣れる', '専門性を高める'],
      allStages: 'すべての段階',
      filters: {
        all: 'すべての段階',
        jobhunt: '就職準備・選考',
        workplace: '入社・職場',
        pro: '専門性・読解',
      },
      contents: {
        practice: { title: '就活 Web テスト対策', summary: 'SPI の言語・非言語を、分野ごとに練習する' },
        read: { title: 'ビジネス資料の読解と書籍', summary: '日本語の原文で、資料の論点と文脈を読む' },
        learn: { title: '職場の日本語と語彙', summary: '報告や相談の場面で、何をどう言うかを判断する' },
        experience: { title: 'Career Game', summary: '職場のケースで判断し、その結果を確かめる' },
        'my-learning': { title: '解答と保存の記録', summary: '間違えた問題と、次に取り組む内容を確かめる' },
      },
    },
    record: {
      title: '戻ってきたとき、どこから続ければいいかわかる',
      lead: '学習記録は、実際の解答と保存だけにもとづきます。解答数が足りないときは、そのことを表示します。',
      panelLabel: '解答記録',
      sampleNotice: 'サンプル画面（実際の記録ではありません）',
      panelBody: '解答のあとの確認問題で、どの段階まで正しく進めたかを確かめられます。',
      steps: [
        { name: '題意', prompt: '何を求める問題か' },
        { name: '整理', prompt: '条件を式に表す' },
        { name: '処理', prompt: '答えを出す' },
      ],
      panelNote: '観察された結果を示すもので、間違いの原因を判定するものではありません。',
    },
    comparePlus: '無料と Plus の違いを見る',
    faq: {
      eyebrow: '始める前の確認',
      title: 'よくある質問 FAQ',
      items: [
        { question: '登録やクレジットカードなしで試せますか？', answer: 'はい。SPI 無料サンプルや公開中の読解・職場表現サンプルは、ログイン不要でブラウザからすぐ体験できます。' },
        { question: '表示言語を切り替えても、教材の日本語レベルは変わりませんか？', answer: '変わりません。ヘッダーから繁體中文・简体中文・日本語の UI を切り替えられ、教材本文や実戦表現は本物のビジネス日本語のまま学べます。' },
        { question: '学習記録に架空のスコアやランクは表示されますか？', answer: '表示されません。実際の解答と保存履歴だけにもとづき、次に復習すべき内容を分かりやすく示します。' },
      ],
    },
    founders: {
      lead: '「N1の先で、日本語を本当に仕事で使える力にするには？」という問いから、Business Japanese Hub は始まりました。',
      aboutLink: 'Business Japanese Hub について',
    },
  },
  plus: {
    eyebrow: '会員プラン',
    headline: {
      opening: ['教材が増える', 'だけではない。'],
      marked: ['あなたが何を', 'してきたか'],
      ending: ['を', '覚えている。'],
    },
    lead: '日本での就職活動から入社後まで、学びの記録をつなぐ Business Japanese Hub の会員プランです。',
    startFree: 'まず無料の SPI を解く',
    priceLabel: '先行提供',
    priceAmount: 'NT$299',
    pricePeriod: '/ 月',
    priceDisclosure: '先行提供は月額制です。年額プランは現在お申し込みいただけません。料金や提供内容を自動で変更することはありません。',
    priceStatus: { closed: '準備中・現在お支払いはできません', open: 'お申し込みを受け付けています' },
    availabilityTitle: '先行提供は準備中です',
    availabilityBody: 'Plus の正式な会員向け教材は準備中です。「読む」と「職場の日本語」で公開しているのは、架空の場面を扱ったオリジナルのサンプル教材です。この画面ではまだ Plus のお支払いを開始できません。会員資格を確認できない場合は、対象教材を利用できません。',
    checkout: {
      openTitle: '先行提供のお申し込み',
      openBody: '月額 NT$299 の定期課金です。毎月自動で更新され、決済は綠界科技（ECPay）のクレジットカード決済ページで行います。',
      consent: '毎月自動更新される定期課金であること、解約後も支払済み期間の終了まで利用できることを確認しました。',
      cta: 'Plus に申し込む',
      starting: '決済ページへ移動しています…',
      signInPrompt: 'お申し込みにはログインが必要です。',
      alreadyMember: 'すでに Plus 会員です。',
      subscriptionOpen: '再度お申し込みになるには、先に下の解約パネルで現在の定期購読を解約してください。',
      closed: '現在お申し込みを受け付けていません。',
      failed: 'お申し込みを開始できませんでした。時間をおいて再度お試しください。',
      returnedTitle: 'お支払い結果を確認しています',
      returnedBody: '決済の反映には数分かかる場合があります。会員状態は自動で更新されます。',
    },
    launchNotice: {
      title: '受け付け開始をメールでお知らせします',
      body: 'お申し込みの受け付けを始めるときに、ログイン中のアカウントのメールアドレスへ一度だけお知らせします。ほかの案内には使わず、いつでも取り消せます。',
      signIn: 'ログインしてお知らせを登録する',
      register: '開始のお知らせを受け取る',
      withdraw: 'お知らせの登録を取り消す',
      busy: '処理しています…',
      registered: '開始のお知らせに登録しています。',
      failed: '登録内容を変更できませんでした。時間をおいて再度お試しください。',
    },
    cancel: {
      title: '解約',
      body: '解約すると次回以降の自動課金が停止します。支払済みの期間が終わるまでは Plus をそのまま利用できます。',
      cta: '解約する',
      confirm: '解約しますか？次回以降の課金は行われません。',
      confirmCta: '解約を確定する',
      back: 'やめる',
      busy: '処理しています…',
      doneUntil: '解約しました。{date} まで Plus を利用できます。',
      done: '解約しました。',
      noSubscription: 'このアカウントには解約できる定期課金がありません。',
      lapsedNote: 'お支払いを確認できていないため、現在 Plus はご利用いただけません。解約すると今後の請求の再試行も止まります。',
      statusUnavailable: '定期課金の状態を読み込めませんでした。もう一度確認するか、このまま解約手続きに進めます。',
      retry: '定期課金の状態を再確認する',
      failed: '解約を完了できませんでした。時間をおいて再度お試しください。',
    },
    audienceTitle: '対象となる方',
    audienceBody: 'JLPT N1 に合格し、日本での就職・転職、企業資料の読解、職場での日本語を学びたい方。母語を問わず利用できます。',
    journeyTitle: '日本での仕事につながる学び',
    journeySteps: ['日本での求職を準備する', '選考を通過する', '日本企業で働き始める', '職場の日本語を伸ばし続ける'],
    valueTitle: '無料で使える機能と Plus の役割',
    freeTitle: '無料',
    freeBody: '公開された入口と学習コンテンツで、サービスと自分の課題を確かめられます。',
    plusTitle: 'Plus',
    plusBody: 'Plus では、対象コンテンツや練習の履歴を学習状態へつなぐことを目指しています。会員向け教材は準備中です。記事を増やすだけのプランではありません。',
    learningSystemTitle: '学びの記録を、次の一歩に',
    learningSystemBody: '間違いと復習、保存した表現、進捗、根拠のある弱点シグナル、次の一歩を、説明可能な学習状態としてつなぎます。十分な記録がない場合は、足りない状態を正直に表示します。',
    questions: [
      { question: '最近どこまで進んだか', title: '解答と保存の記録', body: '保存された練習の解答と、保存した記事や職場の教材を、あとから確かめられます。' },
      { question: '何度も間違えているのはどこか', title: '間違えた問題の復習', body: '間違えた問題は復習リストに残り、同じ問題に正解すると外れます。' },
      { question: 'いま復習すべきものは何か', title: '分野ごとの記録', body: '見直したい分野を、解答数と間違いの数で示します。解答数が足りないときは、傾向を示しません。' },
      { question: '次に何をすればいいか', title: '次の一歩', body: '記録にもとづいて、次に取り組む練習を 1 つ示します。' },
    ],
    surfacesTitle: 'Plus で提供を予定している学び',
    surfaces: [
      { title: '練習', body: 'Web テストなどの練習記録を振り返りに活かせるようにする予定です。正式な会員向け練習教材は準備中です。' },
      { title: '読む', body: '日本のビジネス情報や長文を読む学びを提供予定です。現在公開中なのは架空のオリジナル教材サンプルで、正式な会員向け記事は準備中です。' },
      { title: '学ぶ / 職場の日本語', body: '入社後の報連相、会議、文書などを学ぶ教材を提供予定です。現在公開中なのは架空のオリジナル教材サンプルで、正式な会員向け教材は準備中です。' },
      { title: '学習記録', body: '実際の解答や保存済み教材を振り返る機能を提供予定です。利用できる学習記録がないときは、データ不足として表示します。' },
    ],
    accessTitle: 'アクセス状態を正直に表示',
    accessBody: '会員資格を確認してから Plus の対象教材を表示します。確認できない場合は、時間をおいて再度お試しください。',
    previewTitle: 'Plus の提供予定内容',
    previewBody: 'Plus の会員向け教材は準備中です。「読む」と「職場の日本語」で公開しているのは、架空の場面を扱ったオリジナルのサンプル教材です。',
    freeLabel: '無料',
    plusLabel: 'Plus',
    freeAction: '無料の学習を始める',
    memberAction: '学習記録を見る',
    states: {
      publicTitle: '無料で使える教材',
      publicBody: '公開コンテンツと無料の入口はそのまま利用できます。',
      checkingTitle: '会員状態を確認しています',
      checkingBody: 'サーバーの確認が終わるまで Plus コンテンツはロックされます。',
      signedOutTitle: 'ログインして会員状態を確認',
      signedOutBody: 'Plus のロックは、ログイン後にサーバーが確認した会員状態だけで解除されます。',
      nonMemberTitle: '現在は無料でご利用中です',
      nonMemberBody: 'このアカウントに有効な Plus 会員資格は確認できません。',
      activeMemberTitle: 'Plus が有効です',
      activeMemberBody: 'このアカウントはサーバー上で有効な Plus 会員として確認されました。',
      unavailableTitle: '会員状態を確認できません',
      unavailableBody: '安全のため Plus コンテンツはロックしたままです。時間をおいてもう一度お試しください。',
      retry: 'もう一度確認する',
    },
  },

  learningModes: {
    navigationLabel: '学習モード',
    serviceLabel: '学習サービス',
    serviceTitle: '次に役立つ学び方を選ぶ',
    continueTitle: 'ほかのモードを見る',
    modes: {
      learn: {
        title: '学ぶ',
        summary: '実際の職場場面から、使える判断力を身につける。',
        lead: '日本の職場で必要な判断・表現・背景を学びます。',
      },
      read: {
        title: '読む',
        summary: '日本のビジネス情報と長文コンテンツを文脈の中で読む。',
        lead: '既存のライブラリとリーダーを通じて、日本語のビジネス情報を直接読みます。',
      },
      practice: {
        title: '練習',
        summary: '言語を職場の行動につなげる反復練習に取り組む。',
        lead: '反復できる想起と判断の練習を、ここから整備していきます。',
      },
      'my-learning': {
        title: '学習記録',
        summary: '実際の進捗・復習・保存項目・次の一歩に戻る。',
        lead: '解答と保存した教材を振り返り、次に取り組む内容を選べます。',
      },
      experience: {
        title: '体験',
        summary: '具体的な物語の中で職場の判断を試し、その結果を知る。',
        lead: 'Career Game で職場の場面を体験し、判断とその結果を考えます。',
      },
    },
    read: {
      capabilityTitle: '長文を読む',
      capabilityLead:
        '公開中の書籍を選び、詳細ページから本文を読めます。個人の書籍と読書の進捗はマイライブラリで確認できます。',
      browseLibrary: 'マイライブラリを開く',
    },
    experience: {
      capabilityTitle: 'Career Game',
      capabilityLead: '物語形式の職場ケースを通じて、場面に応じた判断を試します。',
      openCareerGame: 'Career Game を開く',
    },
  },
  library: {
    title: 'マイライブラリ',
    signedOut: 'ログインすると、購入した書籍と読書の進捗がここに表示されます。',
    empty: 'まだ書籍を購入していません。',
    browseBooks: '書籍を探す',
    continueReading: '続きを読む',
    allOwned: '所有している本',
    lastRead: '最後に読んだ位置',
    loading: '読み込み中…',
    loadFailed: 'ライブラリの読み込み中にエラーが発生しました。',
    retry: '再試行',
  },
  libraryLink: {
    title: '関連する読書が見つかりません',
    message: 'この関連コンテンツは、現在のライブラリでは利用できません。',
  },
  book: {
    title: '書籍詳細',
    lead: 'この書籍の詳細情報は準備中です。',
    notFound: 'この書籍は見つかりませんでした。',
    about: 'この本について',
    audience: '想定読者',
    prerequisite: '前提となる日本語力',
    authors: '著者',
    publicationDetails: '書籍情報',
    editionLabel: '版',
    released: '発行',
    language: '言語',
    purchase: '購入する',
    preview: '試し読み',
    seeContents: '目次を見る',
    pending: '確認中…',
    purchaseUnavailable: '決済は準備中です。',
    noLongerOffered: 'この書籍の続きは現在提供していません。以前にご購入いただいた方は、ログインすると続きを読めます。',
    browseFreeReading: '無料で読める教材を見る',
    ownedLabel: '取得済み',
    freeReadingNote: 'この本は全章を無料でお読みいただけます。',
  },
  reader: {
    backToBook: '書籍へ戻る',
    backToLibrary: 'ライブラリへ戻る',
    bookNotFound: 'この書籍は見つかりませんでした。',
    chapterNotFound: 'この章は見つかりませんでした。',
    tableOfContents: '目次',
    settings: '表示設定',
    revealChrome: '目次と設定を表示',
    close: '閉じる',
    skipToChapterBody: '章の本文へスキップ',
    chapterNav: '章のナビゲーション',
    previousChapter: '前の章',
    nextChapter: '次の章',
    readFromStart: '読み始める',
    continueReading: '続きを読む',
    progressLabel: '読書の進捗',
    chapterLabel: (order: number) => `第 ${order} 章`,
    fontSize: '文字サイズ',
    theme: '表示テーマ',
    font: '書体',
    fontSerif: '明朝',
    fontSans: 'ゴシック',
    themeLight: 'ライト',
    themeSepia: 'セピア',
    themeDark: 'ダーク',
    fontSizeSmall: '小',
    fontSizeStandard: '標準',
    fontSizeLarge: '大',
    fontSizeXLarge: '特大',
    vocab: '語彙',
    meaning: '意味',
    reading: '読み',
    partOfSpeech: '品詞',
    example: '例',
    expressionExample: '表現例',
    dialogue: '会話',
    calloutNote: 'ポイント',
    calloutTip: 'ヒント',
    calloutWarning: '注意',
    calloutInfo: '情報',
    caseStudy: 'ケーススタディ',
    doLabel: 'やるべきこと',
    dontLabel: 'やめるべきこと',
    exercise: '練習問題',
    hint: 'ヒントを見る',
    showAnswer: '解答を見る',
    hideAnswer: '解答を隠す',
    answer: '解答',
    explanation: '解説',
    authorNote: '著者から',
    outcome: '結果',
    question: '問い',
  },
  readerGate: {
    beyondPreview: 'この先はプレビューの範囲外です。',
    locked: 'この書籍の閲覧には、以前に取得した利用資格が必要です。',
    previewNote: '無料プレビューは引き続きお読みいただけます。',
    backToBook: '書籍に戻る',
  },
  notFound: {
    title: 'ページが見つかりません',
    message: 'お探しのページは存在しないか、移動した可能性があります。',
    backHome: 'ホームに戻る',
  },
  footer: {
    note: '© Business Japanese Hub',
  },
  legal: {
    title: '法律情報',
    lead: '本サイトの利用条件・プライバシー・法令に基づく表記等を掲載しています。',
    documentsLabel: '文書一覧',
    documentNotFound: '指定された文書は見つかりませんでした。',
    backToIndex: '法律情報の一覧に戻る',
    draftNotice: '本ページはドラフトです。法律専門家による審査前であり、内容は変更される可能性があります。',
    versionLabel: '版',
    statusLabel: 'ステータス',
    statusDraft: 'ドラフト',
    statusReview: 'レビュー中',
    statusLive: '公開',
    revisedLabel: '改訂',
    footerLabel: '法律情報',
    sellerDisclosureLabel: '販売者：',
    sellerDisclosurePending: '登録名確認中',
    legalLanguageFallback: 'この文書には簡体字中国語版がありません。以下に繁体字中国語の文書を表示しています。',
  },
  checkout: {
    consentTitle: '事前同意（デジタルコンテンツの即時提供）',
    waiverNoticeLabel: '7日間クーリング・オフ適用除外の告知',
    consentLabel: 'デジタルコンテンツの即時提供・ダウンロードに同意します',
    consentRequiredHint: '購入を続けるには上記に同意する必要があります。',
    confirmPurchase: '同意して購入する',
    cancel: '戻る',
    jurisdictionTitle: 'お住まいの国・地域を選択してください',
    jurisdictionNote:
      '購入に適用される消費税の取扱いと法定表示は、表示言語ではなくお客様の消費者所在地に基づいて決まります。',
    jurisdictionTW: '台湾の消費者',
    jurisdictionJP: '日本の消費者',
  },
  auth: {
    account: 'アカウント',
    signIn: 'ログイン',
    createAccount: 'アカウント作成',
    signOut: 'ログアウト',
    email: 'メールアドレス',
    password: 'パスワード',
    submitSignIn: 'ログインして続ける',
    submitSignUp: 'アカウントを作成して続ける',
    cancel: '閉じる',
    switchToSignIn: 'すでにアカウントをお持ちの方',
    switchToSignUp: '初めての方はこちら',
    failure: '認証できませんでした。入力内容をご確認ください。',
    rateLimited: '試行回数が上限に達しました。しばらく待ってから再度お試しください。',
    alreadyRegistered: 'このメールアドレスはすでに登録されています。ログインしてください。',
    invalidCredentials: 'メールアドレスまたはパスワードが正しくありません。',
    emailNotConfirmed: 'メールアドレスの確認が完了していません。確認メール内のリンクを開いてください。',
    confirmationSent: '確認メールを送信しました。メール内のリンクを開いてから、もう一度ログインしてください。',
    authRequired: '購入を続けるにはログインまたはアカウント作成が必要です。',
    loading: '確認中…',
  },
  purchaseResult: {
    title: '購入結果',
    missingOrder: '注文番号がありません。',
    pending: '決済確認中…',
    stillProcessing:
      '決済の確認がまだ完了していません。しばらくしてから再度ご確認いただくか、ライブラリで最新の状態をご確認ください。',
    succeededTitle: '購入が完了しました',
    succeededMessage: 'ご購入ありがとうございます。本書はライブラリに追加されました。',
    refundedTitle: '返金が完了しました',
    refundedMessage: 'この注文は返金済みです。書籍へのアクセスは終了しました。',
    failedTitle: '決済に失敗しました',
    failedMessage: '決済が完了しませんでした。もう一度お試しください。',
    cancelledTitle: '購入はキャンセルされました',
    cancelledMessage: '注文はキャンセルされました。',
    receiptLabel: '注文の領収書',
    orderNumber: '注文番号',
    bookTitleLabel: '書籍',
    amountLabel: '金額',
    paymentMethodLabel: '支払方法',
    deliveryMethodLabel: '引渡方法',
    deliveryLibrary: '決済確認後、ライブラリへ即時配信',
    deliveryRevoked: 'アクセス終了',
    refundPolicyLabel: 'キャンセル・返金：',
    refundPolicySummary: 'デジタルコンテンツのため、決済後のキャンセルは原則として受け付けません。不具合がある場合はお問い合わせください。',
    refundPolicyLink: '返品・返金ポリシー',
    supportLabel: 'お問い合わせ：',
    notAvailable: '未確定',
    statusLabel: 'ステータス',
    statusSucceeded: '完了',
    statusRefunded: '返金済み',
    taxInclusive: '（税込）',
    goToLibrary: 'ライブラリへ',
    backToBook: '書籍へ戻る',
  },
}

const en: AppStrings = {
  learningUi: {
    ...enLearningUi,
    webWhatIsAskedLabel: 'What the question asks',
    webSolutionLabel: 'Approach',
    webExplanationLabel: 'Explanation',
  },
  catalogFilter: { count: (items: number) => `(${items})`, showAll: 'Show all' },
  reading: {
    eyebrow: 'BUSINESS READING', title: 'Read Japanese business material in context',
    lead: 'Start with Japanese source material, then examine its vocabulary, argument, and workplace context.',
    categoryLabel: 'Material type', allCategories: 'All',
    categories: { 'business-news': 'Business news', 'company-ir': 'Company and IR', 'industry-report': 'Industry reports', 'government-report': 'Government material', 'business-document': 'Business documents' },
    emptyCategory: 'There are no published articles in this category yet.', emptyCatalog: 'No articles are published yet.',
    noteLabel: (note: number) => `note ${note}`,
    plusUnavailableTitle: 'Plus Reading', plusUnavailableBody: 'No Plus articles are currently published. Released content will be delivered only after the server confirms membership.',
    related: 'Continue learning', source: 'Source', sourceDate: 'Source date', publishedOn: 'Article publication date', japaneseMaterial: 'Japanese material',
    explanation: 'How to read it', vocabulary: 'Vocabulary', logic: 'Argument structure', businessContext: 'Business context',
    davidCommentary: 'David’s perspective', booksTitle: 'Books and long-form reading',
    booksBody: 'For longer topics, continue with the book catalog and Reader.',
    browseBooks: 'Browse books', openReader: 'Read in Reader', openArticle: 'Read article', free: 'Free', plus: 'Plus',
    sampleLabel: 'Original teaching sample, created for this service', notDated: 'No publication date',
    backToRead: 'Back to Reading', unavailable: 'The article could not be loaded. Please try again later.',
    saveLabel: 'Saved article', saveSignIn: 'Sign in to save this article.', savePlusRequired: 'Saving articles is available to Plus members.',
    saveCheckingMembership: 'Checking membership status.', saveLoading: 'Checking saved status.', saveReady: 'You can save this article.',
    saveSaved: 'This article is saved.', saveStale: 'The saved version is no longer published.', saveUnavailable: 'Saved status is unavailable.',
    saveRetry: 'Try again', saveAction: 'Save article', removeSave: 'Remove saved article', saveCurrentVersion: 'Save current version', saveWorking: 'Working…',
  },
  workplaceLearn: {
    title: 'Japanese at Work', lead: 'Learn what to communicate and how to express it through situations from working in Japan.',
    categories: { 'workplace-communication': 'Workplace communication', 'thinking-problem-solving': 'Thinking and problem solving', 'documents-data': 'Documents and data', 'meetings-projects': 'Meetings and projects', 'workplace-vocabulary': 'Japanese workplace vocabulary' },
    categoryKicker: 'BROWSE BY CATEGORY', categoryTitle: 'Workplace topics', allCategories: 'All topics', filterLabel: 'Filter by category', emptyCategory: 'Materials for this topic are being prepared.', emptyCatalog: 'No materials are published yet.',
    lessonLabel: 'Workplace situation', vocabularyLabel: 'Workplace vocabulary', openItem: 'Read material', vocabularyIndexLink: 'Vocabulary list', vocabularyIndexTitle: 'Japanese workplace vocabulary', vocabularyIndexLead: 'Review meaning, workplace use, and points to watch for.',
    backToLearn: 'Back to Learn', backToVocabulary: 'Back to vocabulary', legacyLinkPrefix: 'Existing Learn course: ', situation: 'Situation', meaning: 'Meaning in context', objective: 'Learning objective', whatToDo: 'What to do', whatToSay: 'What to say', examples: 'Examples', caution: 'Register and relationship context', relatedVocabulary: 'Related vocabulary', takeaway: 'Carry this into the next situation',
    termLabel: 'Term', reading: 'Reading', meaningLabel: 'Meaning', nuance: 'Workplace nuance', usage: 'Usage context', register: 'Register', relationship: 'Relationship context', example: 'Example', related: 'Related materials', relatedUnavailable: 'This material is currently unavailable.', sampleNote: 'Hypothetical, original teaching example. Usage is not universal across companies or workplaces.',
    loading: 'Loading material.', unavailable: 'This material is unavailable right now. Please try again later.', vocabularyEmpty: 'No workplace vocabulary is currently published.',
    selfPracticeTitle: 'Try a rewrite', selfPracticePrompt: 'Adapt the example to a plausible situation of your own. Choose the facts to share, your next action, and a tone that fits the person you are addressing.', selfPracticeLabel: 'Write your own version', selfPracticeNoSave: 'Your response stays on this page and is not saved or scored.',
    saveLabel: 'Save to My Learning', saveSignedOut: 'Sign in to save this material. Saving is available to Plus members.',
    saveCheckingMembership: 'Checking Plus membership.', saveNonMember: 'Saving Workplace Learn material requires Plus membership.',
    saveMembershipUnavailable: 'Membership status is unavailable.', saveContentLoading: 'Loading material.', saveLoading: 'Checking saved status.',
    saveReady: 'You can save this material to My Learning.', saveSaved: 'Saved to My Learning. This does not indicate completion or mastery.',
    saveStale: 'The saved version is no longer available. You can remove this save.', saveConflict: 'This save was not accepted; no new saved item was confirmed. Check the current version and try again.', saveUnavailable: 'Saved status is unavailable.',
    saveAction: 'Save to My Learning', removeSave: 'Remove save', saveWorking: 'Working…', saveRetry: 'Try again',
  },
  app: {
    name: 'Business Japanese Hub',
    tagline: 'A platform for learning business Japanese',
  },
  nav: {
    main: 'Main navigation',
    home: 'Home',
    library: 'My Library',
    plus: 'Plus',
    plusName: 'Business Japanese Hub Plus',
    skipToContent: 'Skip to content',
    closeMenu: 'Close menu',
    about: 'About',
    brandHome: 'Business Japanese Hub home',
    more: 'More',
    experienceSiteHint: 'Career Game opens on a separate site',
    footer: 'Footer navigation',
  },
  language: {
    label: 'Website language',
    options: { ja: '日本語', 'zh-TW': '繁體中文', 'zh-CN': '简体中文', en: 'English' },
  },
  appearance: {
    label: 'Appearance',
    system: 'System',
    light: 'Light',
    dark: 'Dark',
    readFailed: 'Your appearance preference could not be read. Using the system setting.',
    invalidStored: 'Your saved appearance preference was not recognized. Using the system setting.',
    writeFailed: 'Your appearance preference could not be saved. Your choice still applies in this tab.',
  },
  storefront: {
    catalog: 'All books',
    bookLabel: 'BOOK',
    viewDetails: 'View details',
    featured: 'Featured',
    free: 'Free',
    owned: 'Owned',
    practiceKicker: 'Put it into practice',
    practiceTitle: 'Turn reading into workplace decisions',
    practiceLead: 'Career Game lets you make decisions and see their consequences in a short workplace case.',
    playCase: 'Play the case',
  },
  home: {
    title: 'Business Japanese Hub',
    lead: 'A learning service for Japanese job hunting, business reading, and growth in the workplace.',
    hero: {
      badge: 'For JLPT N1 holders who work, or want to work, in Japan',
      headline: {
        opening: 'Move beyond ', examJapanese: 'Japanese for JLPT exams', afterExam: ' and', beforeWorkplace: ' into ',
        workplaceJapanese: ['the language of ', 'Japan’s business world'], ending: '.',
      },
      support: 'From recruitment Web tests and company documents to reporting and asking for advice at work: turn Japanese you can read into Japanese you can use.',
      trySpiSample: 'Try the free SPI sample',
      sampleSupport: 'No login required · Japanese explanations included',
      aboutPlus: 'About Plus',
    },
    specimen: {
      label: 'Example',
      explanation: 'Explanation',
      source: 'Free sample lesson (fictional situation)',
    },
    demo: {
      badge: 'Zero-login demo',
      tabs: ['Workplace example', 'N1+ grammar gloss', 'SPI quick drill'],
      readingTag: 'Business reading · N1+ multi-meaning grammar',
      readingHint: 'Click a highlighted phrase below to compare this usage with other common meanings.',
      readingGlosses: {
        kakae: {
          term: 'を抱えつつも、',
          reading: 'をかかえつつも',
          usage: 'In this context: concessive "while carrying downside risks, still...".',
          others: 'Other uses: plain 〜つつ marks simultaneous action; 〜つつある marks ongoing change; 抱える in business means handling issues or projects.',
        },
        mottomo: {
          term: 'もっとも、',
          reading: 'もっとも',
          usage: 'In this context: conjunction 尤も ("however / that said"), introducing the report’s real caution.',
          others: 'Other meanings: ① 最も (adverb: most / highest) ② 尤も (reasonable / understandable, e.g. ごもっともです) ③ 尤も (conjunction: however = this article).',
        },
      },
      readingCta: 'Open Business Reading samples',
      spiTag: 'SPI nonverbal · Percentage & profit (1-min check)',
      spiPromptJa: '原価 2,000 円の商品に 40% の利益を見込んで定価をつけ、定価の 20% 引きで販売しました。利益はいくら？',
      spiChoices: [
        { label: 'A', textJa: '240 円の利益', correct: true },
        { label: 'B', textJa: '400 円の利益', correct: false },
        { label: 'C', textJa: '利益は 0 円', correct: false },
      ],
      spiCorrectLabel: 'Correct',
      spiIncorrectLabel: 'Not quite — check the steps',
      spiExplanation: 'List price = ¥2,800 (¥2,000 × 1.4); 20% off = ¥2,240; profit = ¥240. Subtracting 20% directly from 40% is a classic SPI trap.',
      spiCta: 'Continue to free SPI samples',
    },
    pains: {
      eyebrow: 'Why JLPT N1 alone hits a wall',
      title: 'Three moments every foreign professional in Japan recognizes',
      items: [
        { tag: 'SPI Web test', quote: '"I passed N1, yet decoding SPI nonverbal conditions still eats half my timer."', solution: 'Break each problem into meaning, setup, and working so bottlenecks stand out.' },
        { tag: 'Reports & IR', quote: '"I know every kanji, yet connectors like もっとも hide the real warning."', solution: 'Read authentic Japanese prose with clickable multi-meaning grammar and context notes.' },
        { tag: 'Workplace reporting', quote: '"When a task slips, I want to be honest without sounding unreliable."', solution: 'Practise real workplace phrasing that pairs clear facts with the next update time.' },
      ],
    },
    journey: {
      title: 'Something to learn next, from job hunting to life at work',
      lead: 'Learn along one career path. A job offer is not the finish line.',
      contentLabel: 'Ways to learn',
      stages: ['Preparing', 'Selection', 'Joining', 'Settling in', 'Specializing'],
      allStages: 'Every stage',
      filters: {
        all: 'All stages',
        jobhunt: 'Job hunt',
        workplace: 'On the job',
        pro: 'Deep reading',
      },
      contents: {
        practice: { title: 'Recruitment Web tests', summary: 'Practise SPI verbal and nonverbal units' },
        read: { title: 'Business reading and books', summary: 'Read the argument and context in the original Japanese' },
        learn: { title: 'Workplace Japanese and vocabulary', summary: 'Decide what to say, and how, when reporting or consulting' },
        experience: { title: 'Career Game', summary: 'Make decisions in a workplace case and see the results' },
        'my-learning': { title: 'Answers and saved items', summary: 'Check your mistakes and what to work on next' },
      },
    },
    record: {
      title: 'Know where to pick up when you come back',
      lead: 'Your learning record uses only your real answers and saved items. When there are too few answers, it says so.',
      panelLabel: 'Answer record',
      sampleNotice: 'Sample screen (not a real record)',
      panelBody: 'Check questions after an answer show which steps you completed correctly.',
      steps: [
        { name: 'Meaning', prompt: 'What the question asks for' },
        { name: 'Setup', prompt: 'Express the conditions as an equation' },
        { name: 'Working', prompt: 'Work out the answer' },
      ],
      panelNote: 'This shows observed results. It does not diagnose the cause of a mistake.',
    },
    comparePlus: 'Compare Free and Plus',
    faq: {
      eyebrow: 'Before you begin',
      title: 'Frequently asked questions',
      items: [
        { question: 'Do I need an account or credit card to start?', answer: 'No. Free SPI samples, public reading materials, and workplace lessons work right in your browser.' },
        { question: 'Does switching the UI language simplify the Japanese materials?', answer: 'No. Interface controls switch freely between Traditional Chinese, Simplified Chinese, and Japanese, while authentic Japanese business materials stay intact.' },
        { question: 'Does My Learning invent scores or readiness ratings?', answer: 'No. It records only your real answers and saved items so you know exactly what to review next.' },
      ],
    },
    founders: {
      lead: 'Business Japanese Hub began with one question: after N1, how does Japanese become a real working skill?',
      aboutLink: 'About Business Japanese Hub',
    },
  },
  plus: {
    eyebrow: 'MEMBERSHIP',
    headline: {
      opening: ['More than extra lessons. '],
      marked: ['It remembers what you have done'],
      ending: ['.'],
    },
    lead: 'A membership that connects learning across Japanese job hunting, selection, and life after joining a company.',
    startFree: 'Try the free SPI sample first',
    priceLabel: 'Early Access',
    priceAmount: 'NT$299',
    pricePeriod: '/ month',
    priceDisclosure: 'Early Access is monthly only. Annual billing is not currently available, and the price will not change automatically.',
    priceStatus: { closed: 'In preparation · payment is not available yet', open: 'Subscriptions are open' },
    availabilityTitle: 'Early Access is being prepared',
    availabilityBody: 'Plus payment is not available from this page yet. We only describe learning features that can be delivered, and we keep Plus content locked when membership cannot be confirmed.',
    checkout: {
      openTitle: 'Apply for Early Access',
      openBody: 'This is a recurring monthly charge of NT$299. It renews automatically every month, and payment is made on the ECPay (Green World FinTech Service) credit card checkout page.',
      consent: 'I understand this is a recurring monthly subscription that renews automatically, and that after cancellation I can keep using the service until the end of the paid period.',
      cta: 'Subscribe to Plus',
      starting: 'Taking you to the checkout page…',
      signInPrompt: 'You need to sign in to subscribe.',
      alreadyMember: 'You are already a Plus member.',
      subscriptionOpen: 'Cancel your current subscription in the panel below before subscribing again.',
      closed: 'Subscriptions are not currently being accepted.',
      failed: 'We could not start the checkout. Please try again later.',
      returnedTitle: 'Checking your payment result',
      returnedBody: 'It may take a few minutes for the payment to be reflected. Your membership status updates automatically.',
    },
    launchNotice: {
      title: 'Get an email when applications open',
      body: 'We will email the address of your signed-in account once, when applications open. We will not use this request for anything else, and you can withdraw it at any time.',
      signIn: 'Sign in to request the notice',
      register: 'Notify me when applications open',
      withdraw: 'Withdraw my request',
      busy: 'Working…',
      registered: 'You will be notified when applications open.',
      failed: 'We could not change your request. Please try again later.',
    },
    cancel: {
      title: 'Cancel subscription',
      body: 'Cancelling stops future automatic charges. You can keep using Plus until the paid period ends.',
      cta: 'Cancel subscription',
      confirm: 'Cancel your subscription? You will not be charged again.',
      confirmCta: 'Confirm cancellation',
      back: 'Keep it',
      busy: 'Processing…',
      doneUntil: 'Your subscription is cancelled. You can use Plus until {date}.',
      done: 'Your subscription is cancelled.',
      noSubscription: 'This account has no recurring subscription to cancel.',
      lapsedNote: 'We could not confirm your payment, so Plus is not available right now. Cancelling also stops future payment retries.',
      statusUnavailable: 'We could not load your subscription status. You can check again or continue to cancellation.',
      retry: 'Check subscription status again',
      failed: 'We could not complete the cancellation. Please try again later.',
    },
    audienceTitle: 'Who it is for',
    audienceBody: 'Chinese-speaking learners around JLPT N2 to N1 who need Japanese for job hunting, reading business materials, or workplace communication after joining a Japanese company.',
    journeyTitle: 'Learning that follows the work journey',
    journeySteps: ['Prepare for a job in Japan', 'Move through the selection process', 'Start work at a Japanese company', 'Keep improving workplace Japanese'],
    valueTitle: 'How Free and Plus work together',
    freeTitle: 'Free',
    freeBody: 'Use public entry points and learning content to discover the service and identify what you need to work on.',
    plusTitle: 'Plus',
    plusBody: 'Beyond eligible learning content and practice, Plus is meant to connect your learning state over time. It is not only a plan for unlocking more articles.',
    learningSystemTitle: 'Built around the Learning System',
    learningSystemBody: 'Mistakes and review, saved expressions, progress, evidence-based weak-area signals, and the next useful step should form an explainable learning state. When there is not enough evidence, Plus should show that honestly.',
    questions: [
      { question: 'How far did I get recently?', title: 'Answers and saved items', body: 'Look back at your recorded practice answers and the articles and lessons you saved.' },
      { question: 'What do I keep getting wrong?', title: 'Mistake review', body: 'Missed questions stay on your review list until you answer the same question correctly.' },
      { question: 'What should I review now?', title: 'Records by unit', body: 'Units worth revisiting are shown with answer and mistake counts. With too few answers, no trend is shown.' },
      { question: 'What should I do next?', title: 'Next step', body: 'Your record points to one practice unit to take on next.' },
    ],
    surfacesTitle: 'Learning surfaces where Plus can add value',
    surfaces: [
      { title: 'Practice', body: 'Connect Web Test and practice history to a learning state you can review later.' },
      { title: 'Read', body: 'Connect Japanese business information and long-form reading to your learning record.' },
      { title: 'Learn / Work in Japan', body: 'Continue learning the reporting, meeting, document, and workplace skills needed after joining.' },
      { title: 'My Learning', body: 'Aggregate only real evidence from each runtime and make the next action explainable.' },
    ],
    accessTitle: 'Access states stay truthful',
    accessBody: 'Plus is unlocked only by membership state confirmed on the server, never by a browser flag. When status cannot be confirmed, the surface fails closed instead of guessing.',
    previewTitle: 'Plus preview',
    previewBody: 'Even while locked, you can see which learning areas are intended for Plus. Full member bodies and private questions are not shown here.',
    freeLabel: 'FREE',
    plusLabel: 'PLUS',
    freeAction: 'Start with free learning',
    memberAction: 'View My Learning',
    states: {
      publicTitle: 'Available for free',
      publicBody: 'Public content and free entry points remain available.',
      checkingTitle: 'Checking membership',
      checkingBody: 'Plus content stays locked until the server responds.',
      signedOutTitle: 'Sign in to check membership',
      signedOutBody: 'After sign-in, Plus unlocks only when the server confirms an active membership.',
      nonMemberTitle: 'Currently on Free access',
      nonMemberBody: 'No active Plus membership was found for this account.',
      activeMemberTitle: 'Plus is active',
      activeMemberBody: 'This account has an active Plus membership confirmed by the server.',
      unavailableTitle: 'Membership status is unavailable',
      unavailableBody: 'Plus content stays locked for safety. Please try again later.',
      retry: 'Check again',
    },
  },

  learningModes: {
    navigationLabel: 'Learning modes',
    serviceLabel: 'Learning service',
    serviceTitle: 'Find your next useful mode',
    continueTitle: 'Continue exploring',
    modes: {
      learn: {
        title: 'Learn',
        summary: 'Build a workplace capability from a real situation to a usable decision.',
        lead: 'Study the judgment, language, and context behind Japanese workplace communication.',
      },
      read: {
        title: 'Read',
        summary: 'Read Japanese business information and long-form editorial content in context.',
        lead: 'Read business information directly in Japanese, with the existing Library and Reader as long-form paths.',
      },
      practice: {
        title: 'Practice',
        summary: 'Repeat retrieval and judgment practice that connects language to workplace action.',
        lead: 'Practice is the home for repeatable retrieval and judgment surfaces as they become available.',
      },
      'my-learning': {
        title: 'My Learning',
        summary: 'Return to real progress, review, saved items, and the next useful step.',
        lead: 'Your learning state will grow from real, explainable evidence rather than an invented score.',
      },
      experience: {
        title: 'Experience',
        summary: 'Apply workplace judgment in a concrete story and see the consequences.',
        lead: 'Experience is the gateway to the separately deployed Career Game workplace simulator.',
      },
    },
    read: {
      capabilityTitle: 'Long-form reading',
      capabilityLead:
        'Choose a published book from the catalog below to start long-form reading. Your owned books and reading progress remain available in My Library.',
      browseLibrary: 'Open My Library',
    },
    experience: {
      capabilityTitle: 'Career Game',
      capabilityLead: 'Follow the separate Experience runtime to apply workplace judgment in a story-driven case.',
      openCareerGame: 'Open Career Game',
    },
  },
  library: {
    title: 'My Library',
    signedOut: 'Sign in to see the books you own and your reading progress here.',
    empty: 'You don’t own any books yet.',
    browseBooks: 'Browse books',
    continueReading: 'Continue reading',
    allOwned: 'Books you own',
    lastRead: 'Last read',
    loading: 'Loading…',
    loadFailed: 'Something went wrong while loading your library.',
    retry: 'Retry',
  },
  libraryLink: {
    title: 'Related reading is unavailable',
    message: 'This related content is not available in the current Library catalog.',
  },
  book: {
    title: 'Book Details',
    lead: 'Details for this book are coming soon.',
    notFound: 'This book could not be found.',
    about: 'About this book',
    audience: 'Audience',
    prerequisite: 'Prerequisite Japanese level',
    authors: 'Author',
    publicationDetails: 'Book details',
    editionLabel: 'Edition',
    released: 'Released',
    language: 'Language',
    purchase: 'Buy',
    preview: 'Try a sample',
    seeContents: 'View contents',
    pending: 'Checking…',
    purchaseUnavailable: 'Payment is not available yet.',
    noLongerOffered: 'The remaining chapters of this book are not currently offered. If you acquired it earlier, sign in to keep reading.',
    browseFreeReading: 'Explore free reading',
    ownedLabel: 'Owned',
    freeReadingNote: 'Every chapter of this book is free to read.',
  },
  reader: {
    backToBook: 'Back to book',
    backToLibrary: 'Back to Library',
    bookNotFound: 'This book could not be found.',
    chapterNotFound: 'This chapter could not be found.',
    tableOfContents: 'Table of contents',
    settings: 'Display settings',
    revealChrome: 'Show contents and settings',
    close: 'Close',
    skipToChapterBody: 'Skip to chapter body',
    chapterNav: 'Chapter navigation',
    previousChapter: 'Previous chapter',
    nextChapter: 'Next chapter',
    readFromStart: 'Start reading',
    continueReading: 'Continue reading',
    progressLabel: 'Reading progress',
    chapterLabel: (order: number) => `Chapter ${order}`,
    fontSize: 'Text size',
    theme: 'Theme',
    font: 'Typeface',
    fontSerif: 'Serif',
    fontSans: 'Gothic',
    themeLight: 'Light',
    themeSepia: 'Sepia',
    themeDark: 'Dark',
    fontSizeSmall: 'Small',
    fontSizeStandard: 'Standard',
    fontSizeLarge: 'Large',
    fontSizeXLarge: 'Extra large',
    vocab: 'Vocabulary',
    meaning: 'Meaning',
    reading: 'Reading',
    partOfSpeech: 'Part of speech',
    example: 'Example',
    expressionExample: 'Expression',
    dialogue: 'Dialogue',
    calloutNote: 'Note',
    calloutTip: 'Tip',
    calloutWarning: 'Warning',
    calloutInfo: 'Info',
    caseStudy: 'Case study',
    doLabel: 'Do',
    dontLabel: 'Don’t',
    exercise: 'Exercise',
    hint: 'Show hint',
    showAnswer: 'Show answer',
    hideAnswer: 'Hide answer',
    answer: 'Answer',
    explanation: 'Explanation',
    authorNote: 'From the author',
    outcome: 'Outcome',
    question: 'Question',
  },
  readerGate: {
    beyondPreview: 'You’ve reached the end of the preview.',
    locked: 'Reading this book requires previously acquired access.',
    previewNote: 'The free preview remains available to read.',
    backToBook: 'Back to the book',
  },
  notFound: {
    title: 'Page not found',
    message: 'The page you are looking for does not exist or has moved.',
    backHome: 'Back to Home',
  },
  footer: {
    note: '© Business Japanese Hub',
  },
  legal: {
    title: 'Legal',
    lead: 'Terms, privacy, and statutory notices for this platform.',
    documentsLabel: 'Documents',
    documentNotFound: 'The requested document could not be found.',
    backToIndex: 'Back to Legal',
    draftNotice: 'This page is a draft and has not yet been reviewed by legal counsel; content may change.',
    versionLabel: 'Version',
    statusLabel: 'Status',
    statusDraft: 'Draft',
    statusReview: 'In review',
    statusLive: 'Live',
    revisedLabel: 'Revised',
    footerLabel: 'Legal information',
    sellerDisclosureLabel: 'Seller: ',
    sellerDisclosurePending: 'registered name pending confirmation',
    legalLanguageFallback: 'This document is not available in Simplified Chinese. The existing Traditional Chinese version is shown below.',
  },
  checkout: {
    consentTitle: 'Prior consent (immediate delivery of digital content)',
    waiverNoticeLabel: '7-day right-of-withdrawal exclusion notice',
    consentLabel: 'I agree to the immediate provision/download of the digital content',
    consentRequiredHint: 'You must agree to the above to continue.',
    confirmPurchase: 'Agree and pay',
    cancel: 'Back',
    jurisdictionTitle: 'Select your consumer location',
    jurisdictionNote:
      'The tax treatment and legal disclosures applied to your purchase are based on your consumer location, not the display language.',
    jurisdictionTW: 'Taiwan consumer',
    jurisdictionJP: 'Japan consumer',
  },
  auth: {
    account: 'Account',
    signIn: 'Sign in',
    createAccount: 'Create account',
    signOut: 'Sign out',
    email: 'Email',
    password: 'Password',
    submitSignIn: 'Sign in and continue',
    submitSignUp: 'Create account and continue',
    cancel: 'Close',
    switchToSignIn: 'Already have an account?',
    switchToSignUp: 'New here? Create an account',
    failure: 'We could not authenticate you. Check your details and try again.',
    rateLimited: 'Too many attempts. Please wait before trying again.',
    alreadyRegistered: 'This email address is already registered. Please sign in.',
    invalidCredentials: 'The email address or password is incorrect.',
    emailNotConfirmed: 'Your email address is not confirmed. Open the link in your confirmation email.',
    confirmationSent: 'Check your email and confirm your account, then return here to sign in.',
    authRequired: 'Sign in or create an account to continue this purchase.',
    loading: 'Checking…',
  },
  purchaseResult: {
    title: 'Purchase Result',
    missingOrder: 'No order reference was provided.',
    pending: 'Confirming payment…',
    stillProcessing:
      'We are still confirming your payment. Please check again shortly, or view the latest status in your library.',
    succeededTitle: 'Purchase complete',
    succeededMessage: 'Thank you for your purchase. The book has been added to your library.',
    refundedTitle: 'Refund complete',
    refundedMessage: 'This order has been refunded and access to the book has ended.',
    failedTitle: 'Payment failed',
    failedMessage: 'Your payment could not be completed. Please try again.',
    cancelledTitle: 'Purchase cancelled',
    cancelledMessage: 'The order was cancelled.',
    receiptLabel: 'Order receipt',
    orderNumber: 'Order number',
    bookTitleLabel: 'Book',
    amountLabel: 'Amount',
    paymentMethodLabel: 'Payment method',
    deliveryMethodLabel: 'Delivery',
    deliveryLibrary: 'Immediate digital delivery to your Library after payment confirmation',
    deliveryRevoked: 'Access ended',
    refundPolicyLabel: 'Cancellation and refunds:',
    refundPolicySummary: 'Completed digital purchases are generally non-cancellable. Contact support if the content is defective.',
    refundPolicyLink: 'Returns & Refunds Policy',
    supportLabel: 'Support:',
    notAvailable: 'Unavailable',
    statusLabel: 'Status',
    statusSucceeded: 'Completed',
    statusRefunded: 'Refunded',
    taxInclusive: '(tax included)',
    goToLibrary: 'Go to Library',
    backToBook: 'Back to book',
  },
}

const zhTW: AppStrings = {
  learningUi: {
    ...zhTWLearningUi,
    webWhatIsAskedLabel: '題意',
    webSolutionLabel: '解法',
    webExplanationLabel: '解說',
  },
  catalogFilter: { count: (items: number) => `${items} 項`, showAll: '顯示全部' },
  reading: {
    eyebrow: 'BUSINESS READING', title: '在脈絡中閱讀日本商業資料',
    lead: '從日文原文出發，理解詞彙、論點安排與職場背景。',
    categoryLabel: '資料分類', allCategories: '全部',
    categories: { 'business-news': '商業新聞', 'company-ir': '企業與 IR', 'industry-report': '產業報告', 'government-report': '政府資料', 'business-document': '商務文件' },
    emptyCategory: '這個分類目前沒有已公開的文章。', emptyCatalog: '目前沒有已公開的文章。',
    noteLabel: (note: number) => `注${note}`,
    plusUnavailableTitle: 'Plus Reading 文章', plusUnavailableBody: '目前沒有已公開的 Plus 文章。內容發布後，會由伺服器確認會員狀態再提供。',
    related: '接續學習', source: '來源', sourceDate: '來源資料日期', publishedOn: '文章發布日期', japaneseMaterial: '日文原文',
    explanation: '讀解說明', vocabulary: '詞彙', logic: '論點脈絡', businessContext: '商務背景',
    davidCommentary: 'David 觀點', booksTitle: '書籍與長篇閱讀',
    booksBody: '想循序閱讀較長的主題，可前往書籍目錄與 Reader。',
    browseBooks: '瀏覽書籍', openReader: '在 Reader 閱讀', openArticle: '閱讀文章', free: 'Free', plus: 'Plus',
    sampleLabel: '原創教學範例，內容不涉及第三方著作', notDated: '未標示發布日期',
    backToRead: '返回 Read 文章列表', unavailable: '目前無法載入文章，請稍後再試。',
    saveLabel: '已儲存的文章', saveSignIn: '登入後即可儲存文章。', savePlusRequired: '儲存文章提供給 Plus 會員使用。',
    saveCheckingMembership: '正在確認會員狀態。', saveLoading: '正在確認儲存狀態。', saveReady: '可以儲存這篇文章。',
    saveSaved: '已儲存這篇文章。', saveStale: '先前儲存的版本已不再公開。', saveUnavailable: '目前無法確認儲存狀態。',
    saveRetry: '再試一次', saveAction: '儲存文章', removeSave: '取消儲存', saveCurrentVersion: '儲存目前版本', saveWorking: '處理中…',
  },
  workplaceLearn: {
    title: '日本職場實戰', lead: '從日本職場情境出發，學習該傳達什麼，以及如何表達。',
    categories: { 'workplace-communication': '職場溝通', 'thinking-problem-solving': '思考與問題解決', 'documents-data': '文件／資料製作', 'meetings-projects': '會議與專案管理', 'workplace-vocabulary': '日本職場語彙' },
    categoryKicker: 'BROWSE BY CATEGORY', categoryTitle: '職場主題', allCategories: '全部主題', filterLabel: '依類別篩選', emptyCategory: '此主題的教材正在準備中。', emptyCatalog: '目前沒有已公開的教材。',
    lessonLabel: '職場情境課', vocabularyLabel: '職場語彙', openItem: '閱讀內容', vocabularyIndexLink: '語彙列表', vocabularyIndexTitle: '日本職場語彙', vocabularyIndexLead: '除了詞義，也確認職場中的用法與注意事項。',
    backToLearn: '返回 Learn', backToVocabulary: '返回職場語彙', legacyLinkPrefix: '既有 Learn 課程：', situation: '情境', meaning: '情境中的含意', objective: '學習目標', whatToDo: '如何應對', whatToSay: '如何表達', examples: '例句', caution: '語氣與人際關係上的留意', relatedVocabulary: '相關語彙', takeaway: '帶入下一個職場情境',
    termLabel: '詞語', reading: '讀音', meaningLabel: '詞義', nuance: '職場語感', usage: '使用情境', register: '語域', relationship: '對人關係', example: '例句', related: '相關教材', relatedUnavailable: '此教材目前無法使用。', sampleNote: '架空的原創教學範例，不代表所有公司或職場都採用相同用法。',
    loading: '正在載入教材。', unavailable: '目前無法載入教材，請稍後再試。', vocabularyEmpty: '目前沒有已公開的職場語彙。',
    selfPracticeTitle: '自己改寫看看', selfPracticePrompt: '把例句換成自己職場中可能遇到的情境，選擇要傳達的事實、下一步行動，以及適合對方的語氣，再重新寫一次。', selfPracticeLabel: '寫下自己的表達', selfPracticeNoSave: '此處輸入的內容不會儲存或評分。',
    saveLabel: '儲存到 My Learning', saveSignedOut: '登入後可儲存教材；此功能提供 Plus 會員使用。',
    saveCheckingMembership: '正在確認 Plus 會員狀態。', saveNonMember: '儲存 Workplace Learn 教材需要 Plus 會員。',
    saveMembershipUnavailable: '目前無法確認會員狀態。', saveContentLoading: '正在載入教材。', saveLoading: '正在讀取儲存狀態。',
    saveReady: '可以將這項教材儲存到 My Learning。', saveSaved: '已儲存在 My Learning。這不代表完成或精熟。',
    saveStale: '已儲存的教材版本目前無法使用；你可以移除這筆儲存。', saveConflict: '這次儲存未成功；目前沒有確認到新的儲存紀錄。請重新確認版本後再試。', saveUnavailable: '目前無法確認儲存狀態。',
    saveAction: '儲存到 My Learning', removeSave: '移除儲存', saveWorking: '處理中…', saveRetry: '重試',
  },
  app: {
    name: '商務日語中心',
    tagline: '學習商務日語的平台',
  },
  nav: {
    main: '主導覽',
    home: '首頁',
    library: '我的書庫',
    plus: 'Plus',
    plusName: 'Business Japanese Hub Plus',
    skipToContent: '跳到主要內容',
    closeMenu: '關閉選單',
    about: '關於',
    brandHome: 'Business Japanese Hub 首頁',
    more: '其他',
    experienceSiteHint: 'Career Game 會在另一個網站開啟',
    footer: '頁尾導覽',
  },
  language: {
    label: '顯示語言',
    options: { ja: '日本語', 'zh-TW': '繁體中文', 'zh-CN': '简体中文', en: 'English' },
  },
  appearance: {
    label: '外觀',
    system: '系統',
    light: '亮色',
    dark: '深色',
    readFailed: '無法讀取外觀設定，目前使用系統設定。',
    invalidStored: '儲存的外觀設定無法辨識，目前使用系統設定。',
    writeFailed: '無法儲存外觀設定，此分頁仍會使用你選擇的外觀。',
  },
  storefront: {
    catalog: '所有書籍',
    bookLabel: 'BOOK',
    viewDetails: '查看詳情',
    featured: '主打書籍',
    free: '免費',
    owned: '已擁有',
    practiceKicker: '實際演練',
    practiceTitle: '把閱讀知識化為職場判斷',
    practiceLead: '在 Career Game 的短篇職場個案中做出判斷，並查看其結果。',
    playCase: '開始個案',
  },
  home: {
    title: '商務日語中心',
    lead: '從日本求職、商務閱讀到職場成長，持續學習工作中真正需要的日語能力。',
    hero: {
      badge: '給已通過 JLPT N1、正在或希望在日本工作的你',
      headline: {
        opening: '從「', examJapanese: '日文檢定的日文', afterExam: '」，', beforeWorkplace: '成長為「',
        workplaceJapanese: ['日本商業社會', '的日文'], ending: '」。',
      },
      support: '從求職 Web Test、企業資料閱讀，到入社後的報告與商量，把看得懂的日文變成工作上用得出來的日文。',
      trySpiSample: '試做 SPI 免費題',
      sampleSupport: '不需登入・附日文解說',
      aboutPlus: '了解 Plus',
    },
    specimen: {
      label: '例句',
      explanation: '解說',
      source: '可免費閱讀的範例教材（虛構情境）',
    },
    demo: {
      badge: '免登入即時體驗',
      tabs: ['職場例句', '研報多義文法', 'SPI 試做'],
      readingTag: '商業閱讀 · N1+ 多義文法體驗',
      readingHint: '點擊下方虛線標記，查看本篇用法與其他常見含義辨析。',
      readingGlosses: {
        kakae: {
          term: 'を抱えつつも、',
          reading: 'をかかえつつも',
          usage: '【本篇用法】「〜つつも」表逆接讓步（背負下行風險的同時，仍舊…）。',
          others: '【其他常見義】①單用「〜つつ」＝同時進行 ②「〜つつある」＝變化進行中；動詞「抱える」在商務上指背負課題或案件。',
        },
        mottomo: {
          term: 'もっとも、',
          reading: 'もっとも',
          usage: '【本篇用法】接續詞「尤も」（不過／話雖如此，通常寫平假名），用於切入真正警戒點。',
          others: '【其他常見義】①最も（副詞：最・第一）②尤も（名詞／形容動詞：理所當然・有道理，如「ごもっともです」）③尤も（接續詞：不過＝本篇）。',
        },
      },
      readingCta: '前往商業閱讀體驗完整文章',
      spiTag: 'SPI 非語言 · 比例與損益（1 分鐘試做）',
      spiPromptJa: '原価 2,000 円の商品に 40% の利益を見込んで定価をつけ、定価の 20% 引きで販売しました。利益はいくら？',
      spiChoices: [
        { label: 'A', textJa: '240 円の利益', correct: true },
        { label: 'B', textJa: '400 円の利益', correct: false },
        { label: 'C', textJa: '利益は 0 円', correct: false },
      ],
      spiCorrectLabel: '回答正確',
      spiIncorrectLabel: '差一點，看解析',
      spiExplanation: '定價＝2,000×1.4＝2,800 日圓；八折售價＝2,800×0.8＝2,240 日圓；利潤＝240 日圓。直接心算「+40%再-20%＝+20%」是 SPI 最經典陷阱。',
      spiCta: '繼續挑戰完整 SPI 免費範例',
    },
    pains: {
      eyebrow: '為什麼考過 N1 還是卡關？',
      title: '這三個瞬間，你是不是也很有感',
      items: [
        { tag: '就活 SPI', quote: '「N1 考很高，但寫 SPI 非語言時光看懂日文題意就花掉一半時間。」', solution: '拆分「題意・整理・計算」三步驟，快速抓出卡關點。' },
        { tag: '商業研報・IR', quote: '「每個漢字都認識，但『もっとも、〜つつも』讀完還是抓不到報告真正的本音。」', solution: '直接從日文原文切入，標出多義文法、邏輯轉折與商務脈絡。' },
        { tag: '日本職場溝通', quote: '「進度延誤想誠實回報，卻不知道怎麼說才不會讓日本主管覺得沒責任感。」', solution: '透過真實職場案例，練出兼顧事實與下次報告時間的回報表達。' },
      ],
    },
    journey: {
      title: '從求職到入社後，都有下一步可以學',
      lead: '沿著同一條職涯路線學習。拿到內定不是終點。',
      contentLabel: '學習方式',
      stages: ['求職準備', '選考', '入社', '適應職場', '提升專業'],
      allStages: '所有階段',
      filters: {
        all: '全部階段',
        jobhunt: '求職・選考',
        workplace: '入社・職場',
        pro: '商業精讀',
      },
      contents: {
        practice: { title: '求職 Web Test 練習', summary: '依單元練習 SPI 語言與非語言題' },
        read: { title: '商業資料閱讀與書籍', summary: '直接從日文原文掌握論點與脈絡' },
        learn: { title: '職場日文與語彙', summary: '在報告與商量的情境中判斷該說什麼、怎麼說' },
        experience: { title: 'Career Game', summary: '在職場個案中做出判斷，並查看結果' },
        'my-learning': { title: '作答與保存紀錄', summary: '確認答錯的題目與下一步' },
      },
    },
    record: {
      title: '回來的時候，知道從哪裡繼續',
      lead: '學習紀錄只依據實際的作答與保存。作答數不足時，也會如實顯示。',
      panelLabel: '作答紀錄',
      sampleNotice: '範例畫面（並非實際紀錄）',
      panelBody: '作答後的確認題，可以看出正確完成到哪一個步驟。',
      steps: [
        { name: '題意', prompt: '題目要求什麼' },
        { name: '整理', prompt: '把條件寫成算式' },
        { name: '計算', prompt: '求出答案' },
      ],
      panelNote: '這裡顯示觀察到的結果，不判定答錯的原因。',
    },
    comparePlus: '查看免費與 Plus 的差異',
    faq: {
      eyebrow: '開始前你可能想知道',
      title: '常見問題 FAQ',
      items: [
        { question: '一定要註冊帳號或綁定信用卡才能體驗嗎？', answer: '不需要。SPI 免費範例、公開商業閱讀與職場範例都可以在瀏覽器直接練習，免註冊、免綁卡。' },
        { question: '介面預設是繁體中文，教材內容會因此變淺嗎？', answer: '不會。右上角可隨時切換繁體中文、簡體中文與日本語介面，而所有商業文章原文、SPI 題幹與職場例句皆保留原汁原味的商務日文。' },
        { question: '學習紀錄會不會給出虛構的等級或分數？', answer: '不會。學習紀錄只呈現你實際作答與保存的真實結果，幫你在下次回來時精準接續複習。' },
      ],
    },
    founders: {
      lead: 'Business Japanese Hub 從一個問題開始：「N1 之後，我要怎麼讓日文真正變成工作能力？」',
      aboutLink: '關於 Business Japanese Hub',
    },
  },
  plus: {
    eyebrow: 'MEMBERSHIP',
    headline: {
      opening: ['不只是教材變多。'],
      marked: ['它記得你', '做過什麼'],
      ending: ['。'],
    },
    lead: '從日本求職、選考到入社後，把學習狀態串起來的 Business Japanese Hub 會員方案。',
    startFree: '先試做免費 SPI 題',
    priceLabel: 'Early Access',
    priceAmount: 'NT$299',
    pricePeriod: '/ 月',
    priceDisclosure: 'Early Access 目前僅提供月繳，年繳尚未開放購買。價格與提供內容不會自動變更。',
    priceStatus: { closed: '準備中・目前無法付款', open: '目前開放訂閱' },
    availabilityTitle: 'Early Access 正在準備中',
    availabilityBody: '目前還不能在此頁開始 Plus 付款。這裡只會說明實際可提供的學習功能；無法確認會員狀態時，Plus 內容會維持鎖定。',
    checkout: {
      openTitle: '申請 Early Access',
      openBody: '每月 NT$299 的定期扣款。每月自動續訂，付款在綠界科技（ECPay）的信用卡付款頁面完成。',
      consent: '我了解這是每月自動續訂的定期扣款，取消後仍可使用至已付款期間結束。',
      cta: '訂閱 Plus',
      starting: '正在前往付款頁面…',
      signInPrompt: '訂閱需要先登入。',
      alreadyMember: '你已經是 Plus 會員。',
      subscriptionOpen: '請先在下方解約面板取消目前的訂閱，再重新訂閱。',
      closed: '目前未開放訂閱。',
      failed: '無法開始訂閱，請稍後再試。',
      returnedTitle: '正在確認付款結果',
      returnedBody: '付款反映可能需要幾分鐘。會員狀態會自動更新。',
    },
    launchNotice: {
      title: '開放申請時以 email 通知你',
      body: '開放申請時，我們會寄一次通知到你登入帳號的 email，不會用於其他用途，你也可以隨時取消。',
      signIn: '登入並登記通知',
      register: '開放申請時通知我',
      withdraw: '取消登記',
      busy: '處理中…',
      registered: '已登記開放申請通知。',
      failed: '無法變更登記，請稍後再試。',
    },
    cancel: {
      title: '解約',
      body: '解約後將停止之後的自動扣款。在已付款期間結束前，你仍可繼續使用 Plus。',
      cta: '解約',
      confirm: '確定要解約嗎？之後不會再扣款。',
      confirmCta: '確定解約',
      back: '取消',
      busy: '處理中…',
      doneUntil: '已解約。在 {date} 之前仍可使用 Plus。',
      done: '已解約。',
      noSubscription: '這個帳號沒有可解約的定期扣款。',
      lapsedNote: '由於無法確認付款，目前無法使用 Plus。解約後也會停止之後的付款重試。',
      statusUnavailable: '無法讀取定期扣款狀態。你可以重新確認，或繼續解約手續。',
      retry: '重新確認定期扣款狀態',
      failed: '無法完成解約，請稍後再試。',
    },
    audienceTitle: '適合誰',
    audienceBody: '日文程度約 JLPT N2 至 N1，正在準備日本求職、閱讀日本企業資料，或需要適應入社後職場日文的華語學習者。',
    journeyTitle: '跟著日本工作旅程累積',
    journeySteps: ['準備日本求職', '通過選考', '進入日本企業', '持續提升職場日文'],
    valueTitle: 'Free 與 Plus 如何一起運作',
    freeTitle: 'Free',
    freeBody: '透過公開入口與學習內容，先認識服務並確認自己真正需要加強的地方。',
    plusTitle: 'Plus',
    plusBody: '除了符合資格的學習內容與練習，Plus 的核心是持續串起你的學習狀態，而不是只解鎖更多文章。',
    learningSystemTitle: '以 Learning System 為核心',
    learningSystemBody: '錯題與複習、已儲存表達、進度、有證據支持的弱點訊號，以及下一步，應該形成可解釋的學習狀態。資料不足時，Plus 也會誠實顯示不足，而不是製造假進度。',
    questions: [
      { question: '我最近做到哪裡？', title: '作答與保存紀錄', body: '可以回顧已記錄的練習作答，以及保存的文章與職場教材。' },
      { question: '我哪些地方一直錯？', title: '錯題複習', body: '答錯的題目會留在複習清單，答對同一題後才移除。' },
      { question: '現在該複習什麼？', title: '各單元紀錄', body: '以作答數與錯誤數呈現值得回頭看的單元。作答數不足時不顯示趨勢。' },
      { question: '下一步該做什麼？', title: '下一步', body: '依據紀錄，指出一個接下來要做的練習。' },
    ],
    surfacesTitle: 'Plus 可以串起價值的學習 surface',
    surfaces: [
      { title: 'Practice', body: '把 Web Test 與練習紀錄連到之後可以回顧的學習狀態。' },
      { title: 'Read', body: '把日本商務資訊與長篇閱讀連到你的學習紀錄。' },
      { title: 'Learn / Work in Japan', body: '持續學習入社後的報連相、會議、文件與職場溝通。' },
      { title: 'My Learning', body: '只彙整各 runtime 真正存在的 evidence，並解釋下一個有用行動。' },
    ],
    accessTitle: '忠實呈現存取狀態',
    accessBody: 'Plus 只會依伺服器確認的會員狀態解鎖，不會相信瀏覽器旗標。無法確認狀態時會 fail closed，不會猜測你是否具備會員資格。',
    previewTitle: 'Plus 預覽',
    previewBody: '即使內容鎖定，你仍能看到哪些學習區域屬於 Plus。完整會員內容與私有題目不會顯示在這裡。',
    freeLabel: 'FREE',
    plusLabel: 'PLUS',
    freeAction: '先從免費學習開始',
    memberAction: '查看 My Learning',
    states: {
      publicTitle: '目前可免費使用',
      publicBody: '公開內容與免費入口維持可用。',
      checkingTitle: '正在確認會員狀態',
      checkingBody: '在伺服器回覆前，Plus 內容會維持鎖定。',
      signedOutTitle: '登入後確認會員狀態',
      signedOutBody: '登入後，只有伺服器確認的有效會員資格才能解除 Plus 鎖定。',
      nonMemberTitle: '目前是 Free 狀態',
      nonMemberBody: '這個帳號目前沒有有效的 Plus 會員資格。',
      activeMemberTitle: 'Plus 已啟用',
      activeMemberBody: '伺服器已確認這個帳號具有有效的 Plus 會員資格。',
      unavailableTitle: '目前無法確認會員狀態',
      unavailableBody: '為安全起見，Plus 內容維持鎖定。請稍後再試。',
      retry: '重新確認',
    },
  },

  learningModes: {
    navigationLabel: '學習模式',
    serviceLabel: '學習服務',
    serviceTitle: '選擇下一個有用的學習模式',
    continueTitle: '繼續探索',
    modes: {
      learn: {
        title: 'Learn',
        summary: '從真實情境培養能用於職場的判斷力。',
        lead: '學習日本職場溝通背後的判斷、語言與脈絡。',
      },
      read: {
        title: 'Read',
        summary: '在脈絡中閱讀日本商務資訊與長篇內容。',
        lead: '透過既有書庫與閱讀器，直接閱讀日文商務資訊與長篇內容。',
      },
      practice: {
        title: 'Practice',
        summary: '反覆練習提取與判斷，將語言連結到職場行動。',
        lead: '這裡會逐步提供可反覆使用的提取與判斷練習。',
      },
      'my-learning': {
        title: 'My Learning',
        summary: '回到真實進度、複習、已儲存項目與下一個有用步驟。',
        lead: '以可解釋的真實紀錄培養學習狀態，而不是虛構的分數。',
      },
      experience: {
        title: 'Experience',
        summary: '在具體故事中應用職場判斷，了解不同選擇的結果。',
        lead: '前往獨立部署的 Career Game 職場模擬器，體驗故事中的判斷。',
      },
    },
    read: {
      capabilityTitle: '長篇閱讀',
      capabilityLead:
        '從下方的公開書籍目錄選擇書籍，開始長篇閱讀；已擁有的書籍與閱讀進度仍可在我的書庫查看。',
      browseLibrary: '開啟我的書庫',
    },
    experience: {
      capabilityTitle: 'Career Game',
      capabilityLead: '前往獨立的 Experience 執行環境，透過故事化職場個案應用判斷力。',
      openCareerGame: '開啟 Career Game',
    },
  },
  library: {
    title: '我的書庫',
    signedOut: '登入後，您購買的書籍與閱讀進度會顯示在這裡。',
    empty: '您尚未購買任何書籍。',
    browseBooks: '瀏覽書籍',
    continueReading: '繼續閱讀',
    allOwned: '已擁有的書籍',
    lastRead: '上次閱讀位置',
    loading: '載入中…',
    loadFailed: '載入書庫時發生錯誤。',
    retry: '重試',
  },
  libraryLink: {
    title: '找不到相關讀物',
    message: '此相關內容目前不在書庫目錄中。',
  },
  book: {
    title: '書籍詳情',
    lead: '本書的詳細資訊準備中。',
    notFound: '找不到這本書。',
    about: '關於本書',
    audience: '目標讀者',
    prerequisite: '建議日語程度',
    authors: '作者',
    publicationDetails: '書籍資訊',
    editionLabel: '版',
    released: '發行',
    language: '語言',
    purchase: '購買',
    preview: '試讀',
    seeContents: '查看目錄',
    pending: '確認中…',
    purchaseUnavailable: '付款功能準備中。',
    noLongerOffered: '本書的後續章節目前不再提供。先前已購買的讀者可登入繼續閱讀。',
    browseFreeReading: '瀏覽免費閱讀教材',
    ownedLabel: '已擁有',
    freeReadingNote: '本書所有章節均可免費閱讀。',
  },
  reader: {
    backToBook: '返回書籍',
    backToLibrary: '返回書庫',
    bookNotFound: '找不到這本書。',
    chapterNotFound: '找不到這個章節。',
    tableOfContents: '目錄',
    settings: '顯示設定',
    revealChrome: '顯示目錄與設定',
    close: '關閉',
    skipToChapterBody: '跳到章節正文',
    chapterNav: '章節導覽',
    previousChapter: '上一章',
    nextChapter: '下一章',
    readFromStart: '開始閱讀',
    continueReading: '繼續閱讀',
    progressLabel: '閱讀進度',
    chapterLabel: (order: number) => `第 ${order} 章`,
    fontSize: '文字大小',
    theme: '顯示主題',
    font: '字型',
    fontSerif: '明體',
    fontSans: '黑體',
    themeLight: '亮色',
    themeSepia: '米色',
    themeDark: '深色',
    fontSizeSmall: '小',
    fontSizeStandard: '標準',
    fontSizeLarge: '大',
    fontSizeXLarge: '特大',
    vocab: '詞彙',
    meaning: '意思',
    reading: '讀音',
    partOfSpeech: '詞性',
    example: '例句',
    expressionExample: '表達例句',
    dialogue: '會話',
    calloutNote: '重點',
    calloutTip: '提示',
    calloutWarning: '注意',
    calloutInfo: '資訊',
    caseStudy: '個案研究',
    doLabel: '應該做',
    dontLabel: '不應該做',
    exercise: '練習題',
    hint: '查看提示',
    showAnswer: '顯示解答',
    hideAnswer: '隱藏解答',
    answer: '解答',
    explanation: '解說',
    authorNote: '作者的話',
    outcome: '結果',
    question: '問題',
  },
  readerGate: {
    beyondPreview: '這裡已超出試讀範圍。',
    locked: '閱讀本書需具備先前取得的使用資格。',
    previewNote: '免費試讀內容仍可閱讀。',
    backToBook: '返回書籍',
  },
  notFound: {
    title: '找不到頁面',
    message: '您要找的頁面不存在或已移動。',
    backHome: '返回首頁',
  },
  footer: {
    note: '© 商務日語中心',
  },
  legal: {
    title: '法律資訊',
    lead: '本平台的服務條款、隱私權政策及法令標示。',
    documentsLabel: '文件一覽',
    documentNotFound: '找不到指定的文件。',
    backToIndex: '返回法律資訊',
    draftNotice: '本頁內容為草稿，尚未經法律專業審閱，內容可能變更。',
    versionLabel: '版本',
    statusLabel: '狀態',
    statusDraft: '草稿',
    statusReview: '審閱中',
    statusLive: '公開',
    revisedLabel: '修訂',
    footerLabel: '法律資訊',
    sellerDisclosureLabel: '販售者：',
    sellerDisclosurePending: '註冊名稱待確認',
    legalLanguageFallback: '本文件沒有簡體中文版本。以下顯示現有的繁體中文版本。',
  },
  checkout: {
    consentTitle: '事先同意（數位內容即時提供）',
    waiverNoticeLabel: '7 日解除權適用除外告知',
    consentLabel: '本人同意立即提供／下載數位內容',
    consentRequiredHint: '您必須勾選同意後才能繼續購買。',
    confirmPurchase: '同意並付款',
    cancel: '返回',
    jurisdictionTitle: '請選擇您的消費者所在地',
    jurisdictionNote: '您的購買所適用的稅務處理與法定告知，依消費者所在地決定，而非顯示語言。',
    jurisdictionTW: '台灣消費者',
    jurisdictionJP: '日本消費者',
  },
  auth: {
    account: '帳戶',
    signIn: '登入',
    createAccount: '建立帳戶',
    signOut: '登出',
    email: '電子郵件',
    password: '密碼',
    submitSignIn: '登入並繼續',
    submitSignUp: '建立帳戶並繼續',
    cancel: '關閉',
    switchToSignIn: '已有帳戶？',
    switchToSignUp: '第一次來？建立帳戶',
    failure: '無法完成身分驗證，請檢查資料後再試一次。',
    rateLimited: '嘗試次數已達上限，請稍後再試。',
    alreadyRegistered: '此電子郵件已註冊，請登入。',
    invalidCredentials: '電子郵件或密碼不正確。',
    emailNotConfirmed: '電子郵件尚未確認，請開啟確認信中的連結。',
    confirmationSent: '確認信已寄出。請先點選信中連結，再回到這裡登入。',
    authRequired: '請先登入或建立帳戶，再繼續購買。',
    loading: '確認中…',
  },
  purchaseResult: {
    title: '購買結果',
    missingOrder: '缺少訂單編號。',
    pending: '付款確認中…',
    stillProcessing: '付款仍在確認中。請稍後再查看，或至書庫查看最新狀態。',
    succeededTitle: '購買完成',
    succeededMessage: '感謝您的購買。本書已加入您的書庫。',
    refundedTitle: '退款完成',
    refundedMessage: '此訂單已退款，書籍存取權已終止。',
    failedTitle: '付款失敗',
    failedMessage: '付款未能完成，請再試一次。',
    cancelledTitle: '購買已取消',
    cancelledMessage: '訂單已取消。',
    receiptLabel: '訂單收據',
    orderNumber: '訂單編號',
    bookTitleLabel: '書籍',
    amountLabel: '金額',
    paymentMethodLabel: '付款方式',
    deliveryMethodLabel: '交付方式',
    deliveryLibrary: '付款確認後立即交付至書庫',
    deliveryRevoked: '存取權已終止',
    refundPolicyLabel: '取消與退款：',
    refundPolicySummary: '數位內容完成付款後原則上無法取消。如內容有瑕疵，請聯絡客服。',
    refundPolicyLink: '退款政策',
    supportLabel: '客服：',
    notAvailable: '尚未確定',
    statusLabel: '狀態',
    statusSucceeded: '已完成',
    statusRefunded: '已退款',
    taxInclusive: '（含稅）',
    goToLibrary: '前往書庫',
    backToBook: '返回書籍',
  },
}

// Mainland Chinese is a localized shell overlay on the existing
// Traditional Chinese resource. Deeper UI that has not been localized yet has
// a deterministic zh-TW fallback; legal documents use their own defined set.
const zhCN: AppStrings = {
  ...zhTW,
  book: {
    ...zhTW.book,
    noLongerOffered: '本书的后续章节目前不再提供。先前已购买的读者可登录继续阅读。',
    browseFreeReading: '浏览免费阅读教材',
  },
  readerGate: {
    ...zhTW.readerGate,
    locked: '阅读本书需具备先前取得的使用资格。',
    previewNote: '免费试读内容仍可阅读。',
  },
  learningUi: {
    ...zhTW.learningUi,
    webWhatIsAskedLabel: '题意',
    webSolutionLabel: '解法',
    webExplanationLabel: '解说',
  },
  catalogFilter: { count: (items: number) => `${items} 项`, showAll: '显示全部' },
  workplaceLearn: {
    ...zhTW.workplaceLearn,
    title: '日本职场实战', lead: '从日本职场情境出发，学习该传达什么，以及如何表达。',
    categories: { 'workplace-communication': '职场沟通', 'thinking-problem-solving': '思考与问题解决', 'documents-data': '文件／资料制作', 'meetings-projects': '会议与项目管理', 'workplace-vocabulary': '日本职场词汇' },
    categoryTitle: '职场主题', allCategories: '全部主题', filterLabel: '按类别筛选', emptyCategory: '此主题的教材正在准备中。', emptyCatalog: '目前没有已发布的教材。',
    lessonLabel: '职场情境课', vocabularyLabel: '职场词汇', openItem: '阅读内容', vocabularyIndexLink: '词汇列表', vocabularyIndexTitle: '日本职场词汇', vocabularyIndexLead: '除了词义，也确认职场中的用法与注意事项。',
    backToLearn: '返回 Learn', backToVocabulary: '返回职场词汇', legacyLinkPrefix: '现有 Learn 课程：', situation: '情境', meaning: '情境中的含义', objective: '学习目标', whatToDo: '如何应对', whatToSay: '如何表达', examples: '例句', caution: '语气与人际关系方面的注意事项', relatedVocabulary: '相关词汇', takeaway: '带入下一个职场情境',
    termLabel: '词语', reading: '读音', meaningLabel: '词义', nuance: '职场语感', usage: '使用情境', register: '语域', relationship: '人际关系', example: '例句', related: '相关教材', relatedUnavailable: '此教材目前无法使用。', sampleNote: '架空的原创教学示例，不代表所有公司或职场都采用相同用法。',
    loading: '正在加载教材。', unavailable: '目前无法加载教材，请稍后再试。', vocabularyEmpty: '目前没有已发布的职场词汇。',
    selfPracticeTitle: '自己改写看看', selfPracticePrompt: '把例句换成自己职场中可能遇到的情境，选择要传达的事实、下一步行动，以及适合对方的语气，再重新写一次。', selfPracticeLabel: '写下自己的表达', selfPracticeNoSave: '此处输入的内容不会保存或评分。',
    saveSignedOut: '登录后可保存教材；此功能提供 Plus 会员使用。', saveCheckingMembership: '正在确认 Plus 会员状态。',
    saveNonMember: '保存 Workplace Learn 教材需要 Plus 会员。', saveMembershipUnavailable: '目前无法确认会员状态。',
    saveContentLoading: '正在加载教材。', saveLoading: '正在读取保存状态。', saveReady: '可以将这项教材保存到 My Learning。',
    saveSaved: '已保存在 My Learning。这不代表完成或精熟。', saveStale: '已保存的教材版本目前无法使用；你可以移除这条保存。',
    saveLabel: '保存到 My Learning', saveUnavailable: '目前无法确认保存状态。', saveConflict: '这次保存未成功；目前没有确认到新的保存记录。请重新确认版本后再试。', saveAction: '保存到 My Learning', removeSave: '移除保存', saveWorking: '处理中…', saveRetry: '重试',
  },
  reading: {
    ...zhTW.reading,
    title: '在语境中阅读日本商业资料', lead: '从日文原文出发，理解词汇、论点安排与职场背景。',
    categoryLabel: '资料分类', allCategories: '全部',
    categories: { 'business-news': '商业新闻', 'company-ir': '企业与 IR', 'industry-report': '行业报告', 'government-report': '政府资料', 'business-document': '商务文件' },
    emptyCategory: '这个分类目前没有已发布的文章。', emptyCatalog: '目前没有已发布的文章。',
    plusUnavailableTitle: 'Plus Reading 文章', plusUnavailableBody: '目前没有已发布的 Plus 文章。内容发布后，服务器确认会员状态后才会提供。',
    related: '继续学习', source: '来源', sourceDate: '来源资料日期', publishedOn: '文章发布日期', japaneseMaterial: '日文原文',
    explanation: '阅读说明', vocabulary: '词汇', logic: '论点脉络', businessContext: '商务背景',
    davidCommentary: 'David 观点', booksTitle: '书籍与长篇阅读', booksBody: '想循序阅读较长的主题，可前往书籍目录与 Reader。',
    browseBooks: '浏览书籍', openReader: '在 Reader 阅读', openArticle: '阅读文章', sampleLabel: '原创教学示例，不涉及第三方作品', notDated: '未标注发布日期',
    backToRead: '返回 Read 文章列表', unavailable: '目前无法加载文章，请稍后再试。',
    saveLabel: '已保存的文章', saveSignIn: '登录后即可保存文章。', savePlusRequired: '保存文章提供给 Plus 会员使用。',
    saveCheckingMembership: '正在确认会员状态。', saveLoading: '正在确认保存状态。', saveReady: '可以保存这篇文章。',
    saveSaved: '已保存这篇文章。', saveStale: '先前保存的版本已不再公开。', saveUnavailable: '目前无法确认保存状态。',
    saveRetry: '再试一次', saveAction: '保存文章', removeSave: '取消保存', saveCurrentVersion: '保存当前版本', saveWorking: '处理中…',
  },
  app: { name: '商务日语中心', tagline: '学习商务日语的平台' },
  nav: {
    main: '主导航', home: '首页', library: '我的书库', plus: 'Plus',
    plusName: 'Business Japanese Hub Plus', skipToContent: '跳到主要内容',
    closeMenu: '关闭菜单', about: '关于', brandHome: 'Business Japanese Hub 首页', more: '其他',
    experienceSiteHint: 'Career Game 会在另一个网站打开', footer: '页脚导航',
  },
  language: {
    label: '显示语言',
    options: { ja: '日本語', 'zh-TW': '繁體中文', 'zh-CN': '简体中文', en: 'English' },
  },
  appearance: {
    label: '外观', system: '跟随系统', light: '浅色', dark: '深色',
    readFailed: '无法读取外观设置，目前使用系统设置。',
    invalidStored: '已保存的外观设置无法识别，目前使用系统设置。',
    writeFailed: '无法保存外观设置，此标签页仍会使用你选择的外观。',
  },
  storefront: {
    ...zhTW.storefront,
    catalog: '全部书籍', viewDetails: '查看详情', featured: '精选内容', free: '免费', owned: '已拥有',
    practiceKicker: '在实践中应用', practiceTitle: '把阅读所得转化为职场判断',
    practiceLead: '在 Career Game 的职场案例中做出判断，并了解可能带来的结果。', playCase: '开始案例',
  },
  home: {
    title: '商务日语中心',
    lead: '从日本求职、商务阅读到职场成长，持续学习工作中真正需要的日语能力。',
    hero: {
      badge: '给已通过 JLPT N1、正在或希望在日本工作的你',
      headline: {
        opening: '从「', examJapanese: '日语考试中的日语', afterExam: '」，', beforeWorkplace: '成长为「',
        workplaceJapanese: ['日本商业社会', '中的日语'], ending: '」。',
      },
      support: '从求职 Web Test、企业资料阅读，到入职后的汇报与商量，把看得懂的日语变成工作中用得出来的日语。',
      trySpiSample: '试做 SPI 免费题',
      sampleSupport: '不需登录・附日文解说',
      aboutPlus: '了解 Plus',
    },
    specimen: {
      label: '例句',
      explanation: '解说',
      source: '可免费阅读的示例教材（虚构情境）',
    },
    demo: {
      badge: '免登录即时体验',
      tabs: ['职场例句', '研报多义语法', 'SPI 试做'],
      readingTag: '商业阅读 · N1+ 多义语法体验',
      readingHint: '点击下方虚线标记，查看本篇用法与其他常见含义辨析。',
      readingGlosses: {
        kakae: {
          term: 'を抱えつつも、',
          reading: 'をかかえつつも',
          usage: '【本篇用法】「〜つつも」表逆接让步（背负下行风险的同时，仍旧…）。',
          others: '【其他常见义】①单用「〜つつ」＝同时进行 ②「〜つつある」＝变化进行中；动词「抱える」在商务上指背负课题或案件。',
        },
        mottomo: {
          term: 'もっとも、',
          reading: 'もっとも',
          usage: '【本篇用法】接续词「尤も」（不过／话虽如此，通常写平假名），用于切入真正警戒点。',
          others: '【其他常见义】①最も（副词：最・第一）②尤も（名词／形容动词：理所当然・有道理，如「ごもっともです」）③尤も（接续词：不过＝本篇）。',
        },
      },
      readingCta: '前往商业阅读体验完整文章',
      spiTag: 'SPI 非言语 · 比例与损益（1 分钟试做）',
      spiPromptJa: '原価 2,000 円の商品に 40% の利益を見込んで定価をつけ、定価の 20% 引きで販売しました。利益はいくら？',
      spiChoices: [
        { label: 'A', textJa: '240 円の利益', correct: true },
        { label: 'B', textJa: '400 円の利益', correct: false },
        { label: 'C', textJa: '利益は 0 円', correct: false },
      ],
      spiCorrectLabel: '回答正确',
      spiIncorrectLabel: '差一点，看解析',
      spiExplanation: '定价＝2,000×1.4＝2,800 日元；八折售价＝2,800×0.8＝2,240 日元；利润＝240 日元。直接心算「+40%再-20%＝+20%」是 SPI 常见陷阱。',
      spiCta: '继续挑战完整 SPI 免费范例',
    },
    pains: {
      eyebrow: '为什么考过 N1 还是卡壳？',
      title: '这三个瞬间，你是不是也很有同感',
      items: [
        { tag: '就活 SPI', quote: '「N1 考很高，但做 SPI 非言语时光看懂日语题意就花掉一半时间。」', solution: '拆分「题意・整理・计算」三步骤，快速抓出卡关点。' },
        { tag: '商业研报・IR', quote: '「每个汉字都认识，但『もっとも、〜つつも』读完还是抓不到报告真正的重点。」', solution: '直接从日语原文切入，标出多义语法、逻辑转折与商务语境。' },
        { tag: '日本职场沟通', quote: '「进度延误想诚实汇报，却不知道怎么说才不会让日本上司觉得没责任感。」', solution: '通过真实职场案例，练出兼顾事实与下一步安排的汇报表达。' },
      ],
    },
    journey: {
      title: '从求职到入职后，都有下一步可以学',
      lead: '沿着同一条职业路线学习。拿到内定不是终点。',
      contentLabel: '学习方式',
      stages: ['求职准备', '选考', '入职', '适应职场', '提升专业'],
      allStages: '所有阶段',
      filters: {
        all: '全部阶段',
        jobhunt: '求职・选考',
        workplace: '入职・职场',
        pro: '商业精读',
      },
      contents: {
        practice: { title: '求职 Web Test 练习', summary: '按单元练习 SPI 语言与非语言题' },
        read: { title: '商业资料阅读与书籍', summary: '直接从日文原文掌握论点与语境' },
        learn: { title: '职场日语与词汇', summary: '在汇报与商量的情境中判断该说什么、怎么说' },
        experience: { title: 'Career Game', summary: '在职场案例中做出判断，并查看结果' },
        'my-learning': { title: '作答与保存记录', summary: '确认答错的题目与下一步' },
      },
    },
    record: {
      title: '回来的时候，知道从哪里继续',
      lead: '学习记录只依据实际的作答与保存。作答数不足时，也会如实显示。',
      panelLabel: '作答记录',
      sampleNotice: '示例画面（并非实际记录）',
      panelBody: '作答后的确认题，可以看出正确完成到哪一个步骤。',
      steps: [
        { name: '题意', prompt: '题目要求什么' },
        { name: '整理', prompt: '把条件写成算式' },
        { name: '计算', prompt: '求出答案' },
      ],
      panelNote: '这里显示观察到的结果，不判定答错的原因。',
    },
    comparePlus: '查看免费与 Plus 的差异',
    faq: {
      eyebrow: '开始前你可能想知道',
      title: '常见问题 FAQ',
      items: [
        { question: '一定要注册账号或绑定信用卡才能体验吗？', answer: '不需要。SPI 免费范例、公开商业阅读与职场示例都可以在浏览器直接练习，无须注册或绑卡。' },
        { question: '界面切换成中文后，教材内容会因此变浅吗？', answer: '不会。右上角可随时切换繁体中文、简体中文与日语界面，而所有商业文章原文、SPI 题干与职场例句皆保留原汁原味的商务日语。' },
        { question: '学习记录会不会给出虚构的等级或分数？', answer: '不会。学习记录只呈现你实际作答与保存的真实结果，帮助你在下次回来时精准接续复盘。' },
      ],
    },
    founders: {
      lead: 'Business Japanese Hub 从一个问题开始：「N1 之后，我要怎么让日语真正变成工作能力？」',
      aboutLink: '关于 Business Japanese Hub',
    },
  },
  footer: { note: '© 商务日语中心' },
  learningModes: {
    ...zhTW.learningModes,
    navigationLabel: '学习模式', serviceLabel: '学习服务', serviceTitle: '选择下一步适合的学习模式',
    continueTitle: '继续探索',
    modes: {
      learn: { ...zhTW.learningModes.modes.learn, summary: '从真实情境中培养可用于职场的判断力。', lead: '学习日本职场沟通背后的判断、语言与语境。' },
      read: { ...zhTW.learningModes.modes.read, summary: '结合语境阅读日本商业信息与长篇内容。', lead: '通过现有书库与阅读器直接阅读日文商业信息和长篇内容。' },
      practice: { ...zhTW.learningModes.modes.practice, summary: '反复练习提取与判断，把语言能力用于职场行动。', lead: '这里将逐步提供可重复使用的提取与判断练习。' },
      'my-learning': { ...zhTW.learningModes.modes['my-learning'], summary: '回到真实进度、复习内容、已保存项目和下一步。', lead: '根据可解释的真实记录了解学习状态，不使用虚构分数。' },
      experience: { ...zhTW.learningModes.modes.experience, summary: '在具体故事中运用职场判断，并了解不同选择的结果。', lead: '前往独立运行的 Career Game 职场模拟器，在故事中做出判断。' },
    },
  },
  legal: {
    title: '法律信息', lead: '本平台的服务条款、隐私政策及法定披露信息。', documentsLabel: '文件列表',
    documentNotFound: '找不到指定文件。', backToIndex: '返回法律信息',
    draftNotice: '本页内容为草稿，尚未经法律专业人士审阅，内容可能变更。',
    legalLanguageFallback: '本文件暂无简体中文版本，以下显示现有的繁體中文文件。',
    versionLabel: '版本', statusLabel: '状态', statusDraft: '草稿', statusReview: '审核中', statusLive: '已发布',
    revisedLabel: '修订日期', footerLabel: '法律信息', sellerDisclosureLabel: '销售方：',
    sellerDisclosurePending: '登记名称待确认',
  },
  auth: {
    ...zhTW.auth,
    account: '账户', signIn: '登录', createAccount: '创建账户', signOut: '退出登录',
    email: '电子邮箱', password: '密码', submitSignIn: '登录并继续', submitSignUp: '创建账户并继续',
    cancel: '关闭', switchToSignIn: '已有账户？登录', switchToSignUp: '首次使用？创建账户',
    failure: '身份验证失败，请检查输入信息。', confirmationSent: '确认邮件已发送。',
    authRequired: '请登录后继续。', loading: '正在加载…',
  },
}

const stringsByLocale: Record<Locale, AppStrings> = {
  ja,
  en,
  'zh-TW': zhTW,
  'zh-CN': zhCN,
}

export const LOCALE_STORAGE_KEY = 'business-japanese-hub.locale'
const LOCALE_CHANGE_EVENT = 'business-japanese-hub:locale-change'
// If browser storage is unavailable, retain the user's choice for this tab.
// `undefined` means there is no volatile override; `null` means clear it.
let volatileLocaleOverride: Locale | null | undefined

function isLocale(value: string | null): value is Locale {
  return value !== null && (SUPPORTED_LOCALES as readonly string[]).includes(value)
}

/** Map a browser language tag to a supported presentation locale. */
export function localeFromLanguageTag(language: string | null | undefined): Locale | null {
  if (!language) return null
  const normalized = language.trim().replaceAll('_', '-').toLowerCase()
  if (!normalized) return null

  if (
    normalized === 'zh-tw' ||
    normalized === 'zh-hk' ||
    normalized === 'zh-mo' ||
    normalized.startsWith('zh-hant')
  ) {
    return 'zh-TW'
  }
  if (
    normalized === 'zh-cn' ||
    normalized === 'zh-sg' ||
    normalized.startsWith('zh-hans')
  ) {
    return 'zh-CN'
  }
  if (normalized === 'ja' || normalized.startsWith('ja-')) return 'ja'
  if (normalized === 'en' || normalized.startsWith('en-')) return 'en'
  return null
}

function readPersistedLocale(): Locale | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    return isLocale(value) ? value : null
  } catch {
    return null
  }
}

/**
 * Runtime presentation locale. A persisted preference wins when that locale is
 * launched; first-time visitors default to `DEFAULT_LOCALE` (zh-TW) and can
 * switch languages from the header dropdown. Dormant preferences are never
 * overwritten. This value is presentation-only and must never be used to infer
 * consumer jurisdiction, tax treatment, payment provider, or entitlement.
 */
export function getActiveLocale(): Locale {
  const preferred = volatileLocaleOverride !== undefined
    ? volatileLocaleOverride ?? DEFAULT_LOCALE
    : readPersistedLocale() ?? DEFAULT_LOCALE
  return resolveLaunchedLocale(preferred, LAUNCHED_LOCALES)
}

/**
 * Persist or clear a presentation-locale override. Consumers using `useLocale`
 * / `useStrings` update in the same tab; the native `storage` event covers
 * cross-tab changes.
 */
export function setLocalePreference(locale: Locale | null): void {
  if (typeof window === 'undefined') return
  let persisted = true
  try {
    if (locale === null) {
      window.localStorage.removeItem(LOCALE_STORAGE_KEY)
    } else {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
    }
  } catch {
    persisted = false
  }
  volatileLocaleOverride = persisted ? undefined : locale
  window.dispatchEvent(new Event(LOCALE_CHANGE_EVENT))
}

function subscribeLocale(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const onStorage = (event: StorageEvent) => {
    if (event.key === LOCALE_STORAGE_KEY || event.key === null) {
      // A cross-tab storage update supersedes any same-tab fallback choice.
      volatileLocaleOverride = undefined
      onStoreChange()
    }
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener('languagechange', onStoreChange)
  window.addEventListener(LOCALE_CHANGE_EVENT, onStoreChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('languagechange', onStoreChange)
    window.removeEventListener(LOCALE_CHANGE_EVENT, onStoreChange)
  }
}

/** Synchronous lookup — safe anywhere, but prefers `useStrings` in components. */
export function getStrings(locale: Locale = DEFAULT_LOCALE): AppStrings {
  return stringsByLocale[locale] ?? stringsByLocale[DEFAULT_LOCALE]
}

/** Active presentation locale for React components. */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribeLocale, getActiveLocale, () => DEFAULT_LOCALE)
}

/**
 * Reactive component lookup. Without an explicit locale, strings follow the
 * active runtime presentation locale. Passing a locale remains available for
 * deliberately pinned content such as jurisdiction-specific evidence copy.
 */
export function useStrings(locale?: Locale): AppStrings {
  const activeLocale = useLocale()
  const resolvedLocale = locale ?? activeLocale
  return useMemo(() => getStrings(resolvedLocale), [resolvedLocale])
}
