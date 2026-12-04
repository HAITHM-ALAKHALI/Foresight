import { ArrowRight, Building2, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../Components/EmptyState.jsx'
import { PageShell } from '../Components/layout/PageShell.jsx'
import { localizeBusinessProfile } from '../features/workspace/businessDisplay.js'
import { useWorkspace } from '../features/workspace/useWorkspace.js'
import { businessPath } from '../features/workspace/workspaceRoutes.js'
import { useLanguage } from '../i18n/useLanguage.js'

export function BusinessesPage() {
  const { t, language } = useLanguage()
  const { businesses, activeBusiness } = useWorkspace()

  return (
    <PageShell
      pageId="businesses"
      eyebrow={t('pages.businesses.eyebrow')}
      title={t('pages.businesses.title')}
      description={t('pages.businesses.description')}
      badge={
        businesses.some((business) => business.isSyntheticDemo)
          ? t('common.syntheticDemo')
          : undefined
      }
    >
      {businesses.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={t('pages.businesses.emptyTitle')}
          description={t('pages.businesses.emptyBody')}
        />
      ) : (
        <ul className="business-list">
          {businesses.map((business) => {
            const isCurrent = business.id === activeBusiness?.id
            const businessName = business.name[language] ?? business.name.en
            const { location } = localizeBusinessProfile(business, t)

            return (
              <li key={business.id}>
                <Link
                  className="business-card"
                  to={businessPath(business.id)}
                  aria-current={isCurrent ? 'true' : undefined}
                >
                  <span className="business-card__icon" aria-hidden="true">
                    <Building2 size={20} strokeWidth={1.8} />
                  </span>
                  <span className="business-card__copy">
                    <strong>
                      {businessName}
                      {business.isSyntheticDemo && (
                        <span className="demo-label">
                          {t('common.syntheticDemo')}
                        </span>
                      )}
                    </strong>
                    <small>
                      <MapPin size={13} aria-hidden="true" /> {location} ·{' '}
                      {business.baseCurrency}
                    </small>
                  </span>
                  <span className="business-card__status">
                    {isCurrent
                      ? t('pages.businesses.current')
                      : t('pages.businesses.open')}
                  </span>
                  <ArrowRight className="directional-icon" size={16} />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <p className="page-note">{t('pages.businesses.footer')}</p>
    </PageShell>
  )
}
