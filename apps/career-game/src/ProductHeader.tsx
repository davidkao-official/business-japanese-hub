import type { MouseEventHandler, ReactNode } from 'react'
import { BrandGlyph } from '../../../src/components/BrandGlyph'
import { libraryHomeHref } from './library-links'

export function ProductHeader({
  account,
  libraryOriginValue,
  onLibraryClick,
}: {
  account?: ReactNode
  libraryOriginValue: unknown
  onLibraryClick?: MouseEventHandler<HTMLAnchorElement>
}) {
  return (
    <header className="career-game-header">
      <div className="career-game-brand">
        <BrandGlyph />
        <div className="career-game-brand__name">
          <span className="career-game-brand__product" lang="en">
            Career Game
          </span>
          <span className="career-game-brand__platform" lang="en">
            Business Japanese Hub
          </span>
        </div>
      </div>
      <div className="career-game-header__actions">
        <nav className="product-switch" aria-label="プロダクト">
          <a
            aria-label="学習サイトのホームへ"
            href={libraryHomeHref(libraryOriginValue)}
            onClick={onLibraryClick}
            onAuxClick={onLibraryClick}
          >
            <span className="header-context">学習サイトの</span>ホーム<span className="header-context">へ</span>
          </a>
        </nav>
        {account}
      </div>
    </header>
  )
}
