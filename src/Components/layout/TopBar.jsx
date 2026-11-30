import { ChevronDown, MapPin } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage.js'

export function TopBar({ store }) {
  const { language, setLanguage, t } = useLanguage()
  const ownerName = t('store.ownerFullName', {}, store.owner.name)
  const storeName = t('store.name', {}, store.name)
  const initials = store.owner.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((namePart) => namePart[0].toUpperCase())
    .join('')

  return (
    <header className="topbar">
      <div className="topbar__heading">
        <div className="eyebrow">{t('topbar.eyebrow')}</div>
        <h1>{t('topbar.title')}</h1>
      </div>

      <div className="topbar__right">
        <div
          className="language-switcher"
          role="group"
          dir="ltr"
          aria-label={t('language.label')}
        >
          <button
            className="language-switcher__button"
            type="button"
            lang="en"
            aria-pressed={language === 'en'}
            onClick={() => setLanguage('en')}
          >
            {t('language.en')}
          </button>
          <button
            className="language-switcher__button"
            type="button"
            lang="ar"
            aria-pressed={language === 'ar'}
            onClick={() => setLanguage('ar')}
          >
            {t('language.ar')}
          </button>
        </div>

        <div
          className="store-switcher"
          aria-label={`${storeName}, ${t('store.location')}`}
        >
          <span className="store-switcher__icon" aria-hidden="true">
            <MapPin size={17} />
          </span>
          <span className="store-switcher__copy">
            <strong>{storeName}</strong>
            <small>{t('store.location')}</small>
          </span>
          <ChevronDown size={15} className="store-switcher__chevron" />
        </div>
        <span className="topbar__divider" aria-hidden="true" />
        <button
          className="profile"
          type="button"
          aria-label={t('topbar.profileLabel', { name: ownerName })}
        >
          <span className="profile__avatar" aria-hidden="true">{initials}</span>
          <span className="profile__copy">
            <strong>{ownerName}</strong>
            <small>{t('store.ownerRole')}</small>
          </span>
          <ChevronDown size={15} />
        </button>
      </div>
    </header>
  )
}
