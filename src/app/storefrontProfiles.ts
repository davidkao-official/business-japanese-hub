import type { Locale } from '../i18n/locales'

export interface PublicProfileLanguage {
  label: string
  language: 'zh-TW' | 'ja' | 'en'
}

export interface PublicProfileText {
  heading: string
  credentials: readonly string[]
}

export type PublicProfileTextLanguage = 'ja' | 'zh-TW'

export interface PublicProfile {
  text: Record<PublicProfileTextLanguage, PublicProfileText>
  languages?: readonly PublicProfileLanguage[]
}

/**
 * Public-facing profile copy. The Traditional Chinese text was approved in
 * GitHub Issue #70 and stays verbatim; the Japanese text translates it line by
 * line, in the same order (Owner decision 2026-12-04, #166). Keep both free of
 * claims the approved original does not make.
 */
export const FOUNDER_PROFILE: PublicProfile = {
  text: {
    ja: {
      heading: '創業者｜David Kao',
      credentials: [
        '高校在学中に JLPT N1 に合格',
        '台湾の国家試験に合格し、日本語観光ガイド・日本語添乗員の資格を取得',
        '大学在学中に、日本語の家庭教師と中国語・日本語の通訳の経験を積む',
        '日本で MBA（経営学修士）を取得',
        '四大会計事務所の日本法人でのビジネスコンサルタント経験',
        '日本の高度人材制度を通じて、日本の永住権を取得',
      ],
    },
    'zh-TW': {
      heading: '創辦人｜David Kao',
      credentials: [
        '高中時期通過 JLPT N1',
        '通過台灣國家考試，取得日語導遊、日語領隊資格',
        '大學期間累積日文家教及中日口譯經驗',
        '於日本取得 MBA（工商管理碩士）',
        '四大日本法人 Business Consultant 經歷',
        '透過日本高度人才制度取得日本永久居留資格',
      ],
    },
  },
  languages: [
    { label: '繁體中文', language: 'zh-TW' },
    { label: '日本語', language: 'ja' },
    { label: 'English', language: 'en' },
  ],
}

export const COFOUNDER_PROFILE: PublicProfile = {
  text: {
    ja: {
      heading: '共同創業者｜塔奇巧克力（TachikoChoko）',
      credentials: [
        'ライブ配信プラットフォーム「初樂（TrueLoveLive）」でバックエンドエンジニアを務めた経験',
        '冰角工作室でバックエンドリードを務め、主にバックエンドシステムの開発を担当した経験',
        'データベースの性能最適化、クエリ速度、システムアーキテクチャなど、バックエンド技術の課題に長年関心を持つ',
        '名前の「塔奇」は、『攻殻機動隊』のタチコマ（中国語名「塔奇克馬」）に由来',
        '現在は東京に在住し、東京の語学学校で日本語を学習中',
        'エンジニアと日本語学習者という二つの視点から、Business Japanese Hub のプロダクトと技術の開発に参加',
      ],
    },
    'zh-TW': {
      heading: '共同創辦人｜塔奇巧克力（TachikoChoko）',
      credentials: [
        '曾於直播平台「初樂（TrueLoveLive）」擔任後端工程師',
        '曾於冰角工作室擔任後端 Lead，主要負責後端系統開發',
        '長期關注資料庫效能優化、查詢速度與系統架構等後端工程議題',
        '名字中的「塔奇」取自《攻殼機動隊》的塔奇克馬',
        '現居東京，並於東京的語言學校學習日文',
        '以工程師與日語學習者的雙重視角，參與 Business Japanese Hub 的產品與技術開發',
      ],
    },
  },
}

/** The profile text for a UI locale, with the language to mark it in. */
export function publicProfileText(profile: PublicProfile, locale: Locale) {
  const language: PublicProfileTextLanguage = locale.startsWith('zh') ? 'zh-TW' : 'ja'
  return { language, ...profile.text[language] }
}
