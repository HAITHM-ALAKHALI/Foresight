import { ChevronDown, MapPin } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getBusinessSwitchTarget } from '../../features/workspace/businessSwitcher.js'
import { useWorkspace } from '../../features/workspace/useWorkspace.js'
import { getActiveSection } from '../../features/workspace/workspaceRoutes.js'
import { useLanguage } from '../../i18n/useLanguage.js'

const SECTION_TITLE_KEYS = {
  dashboard: 'topbar.title',
  overview: 'topbar.overviewTitle',
  businesses: 'nav.businesses',
  products: 'nav.products',
  sales: 'nav.sales',
  scenarios: 'nav.scenarios',
  settings: 'nav.settings',
  notFound: 'notFound.title',
}

export function TopBar() {
  const { language, setLanguage, t } = useLanguage()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const {
    businesses,
    activeBusiness,
    defaultBusiness,
    isNotFound,
  } = useWorkspace()

  const business = activeBusiness ?? defaultBusiness
  const businessName = business.name[language] ?? business.name.en
  const location = t(
    'store.location',
    {},
    business.profile.location?.label ?? '',
  )
  const ownerName = t(
    'store.ownerFullName',
    {},
    business.profile.ownerName ?? '',
  )
  const initials = ownerName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((namePart) => namePart[0].toUpperCase())
    .join('')

  const activeSection = isNotFound ? 'notFound' : getActiveSection(pathname)
  const headingTitle = t(
    isNotFound
      ? 'notFound.businessTitle'
      : (SECTION_TITLE_KEYS[activeSection] ?? 'topbar.title'),
  )
  const headingEyebrow =
    activeSection === 'dashboard' || activeSection === 'overview'
      ? t('topbar.eyebrow')
      : t('workspace.eyebrow')

  function handleBusinessChange(event) {
    navigate(getBusinessSwitchTarget(pathname, event.target.value))
  }

  return (
    <header className="topbar">
      <div className="topbar__heading">
        <div className="eyebrow">{headingEyebrow}</div>
        <h1>{headingTitle}</h1>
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
          title={`${businessName}, ${location}`}
          data-business-switcher
        >
          <span className="store-switcher__icon" aria-hidden="true">
            <MapPin size={17} />
          </span>
          <span className="store-switcher__copy">
            <select
              className="store-switcher__select"
              value={business.id}
              onChange={handleBusinessChange}
              aria-label={t('workspace.switcherLabel')}
            >
              {businesses.map((businessOption) => (
                <option key={businessOption.id} value={businessOption.id}>
                  {businessOption.name[language] ?? businessOption.name.en}
                </option>
              ))}
            </select>
            <small>{location}</small>
          </span>
          <ChevronDown
            size={15}
            className="store-switcher__chevron"
            aria-hidden="true"
          />
        </div>
        <span className="topbar__divider" aria-hidden="true" />
        <button
          className="profile"
          type="button"
          aria-label={t('topbar.profileLabel', { name: ownerName })}
        >
          <span className="profile__avatar" aria-hidden="true">
            {initials}
          </span>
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
