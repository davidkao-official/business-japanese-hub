import { LanguageControl } from './LanguageControl'
import { Link } from 'react-router-dom'
import { PRODUCT_MODES } from '../app/productModes'
import { useLocale, useStrings } from '../i18n/strings'
import { Brand } from './Brand'
import { legalContentLocaleFor, listLegalDocuments, SELLER_DISCLOSURE } from '../legal-content'

export function Footer() {
  const strings = useStrings()
  const locale = useLocale()
  const legalLocale = legalContentLocaleFor(locale)
  const documents = listLegalDocuments()

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__intro">
            <Brand className="site-footer__brand" />
            <p>{strings.app.tagline}</p>
          </div>
          <nav aria-label={strings.nav.footer} className="site-footer__nav">
            <ul className="site-footer__nav-list">
              {PRODUCT_MODES.map((mode) => (
                <li key={mode.id}>
                  <Link to={mode.href}>{strings.learningModes.modes[mode.id].title}</Link>
                </li>
              ))}
              <li>
                <Link to="/plus" aria-label={strings.nav.plusName}>{strings.nav.plus}</Link>
              </li>
              <li>
                <Link to="/about">{strings.nav.about}</Link>
              </li>
            </ul>
          </nav>
          <nav aria-label={strings.legal.footerLabel} className="site-footer__legal">
            <ul className="site-footer__legal-list">
              <li>
                <Link to="/legal">{strings.legal.title}</Link>
              </li>
              {documents.map((doc) => (
                <li key={doc.id}>
                  <Link lang={legalLocale} to={`/legal/${doc.slug}`}>{doc.titles[legalLocale]}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="site-footer__details">
          <p className="site-footer__seller">
            {strings.legal.sellerDisclosureLabel}
            {/* The pending model value is an internal English placeholder; show
             * only the localized pending state until the seller is confirmed. */}
            {SELLER_DISCLOSURE.pending ? (
              <span className="site-footer__seller-pending">{strings.legal.sellerDisclosurePending}</span>
            ) : (
              <span>{SELLER_DISCLOSURE.name}</span>
            )}
          </p>
          <p className="site-footer__copyright">{strings.footer.note}</p>
        </div>
      </div>
      <LanguageControl />
    </footer>
  )
}
