import { useLocale, useStrings } from '../i18n/strings'
import { publicProfileText, type PublicProfile } from './storefrontProfiles'

/** One founder profile, shared by the homepage and About. */
export function PublicProfileCard({ profile }: { profile: PublicProfile }) {
  const locale = useLocale()
  const ui = useStrings().learningUi
  const text = publicProfileText(profile, locale)

  return (
    <article className="about-profile" lang={text.language}>
      <h3>{text.heading}</h3>
      <ul>
        {text.credentials.map((credential) => (
          <li key={credential}>{credential}</li>
        ))}
      </ul>
      {profile.languages && (
        <p className="about-profile__languages">
          <strong lang={locale}>{ui.aboutLanguagesLabel}</strong>
          <br />
          {profile.languages.map((language, index) => (
            <span key={language.label}>
              {index > 0 && <span aria-hidden="true">｜</span>}
              <span lang={language.language}>{language.label}</span>
            </span>
          ))}
        </p>
      )}
    </article>
  )
}
