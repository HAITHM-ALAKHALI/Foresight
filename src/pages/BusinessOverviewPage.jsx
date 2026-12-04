import {
  ArrowRight,
  BarChart3,
  Box,
  CheckCircle2,
  FileUp,
  MapPin,
  ReceiptText,
  Settings2,
  Sparkles,
  User,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageShell } from '../Components/layout/PageShell.jsx'
import { localizeBusinessProfile } from '../features/workspace/businessDisplay.js'
import { useWorkspace } from '../features/workspace/useWorkspace.js'
import {
  BUSINESSES_PATH,
  businessPath,
} from '../features/workspace/workspaceRoutes.js'
import { useLanguage } from '../i18n/useLanguage.js'

const SHORTCUTS = [
  { id: 'products', icon: Box },
  { id: 'sales', icon: ReceiptText },
  { id: 'imports', icon: FileUp },
  { id: 'scenarios', icon: Sparkles },
  { id: 'settings', icon: Settings2 },
]

export function BusinessOverviewPage() {
  const { t, language } = useLanguage()
  const { activeBusiness: business, summary } = useWorkspace()

  if (!business) {
    return null
  }

  const businessName = business.name[language] ?? business.name.en
  const { location, ownerName } = localizeBusinessProfile(business, t)

  const summaryItems = [
    {
      id: 'currency',
      icon: Wallet,
      label: t('workspace.currencyLabel'),
      value: business.baseCurrency,
    },
    {
      id: 'location',
      icon: MapPin,
      label: t('workspace.locationLabel'),
      value: location,
    },
    {
      id: 'owner',
      icon: User,
      label: t('workspace.ownerLabel'),
      value: ownerName || '—',
    },
    {
      id: 'status',
      icon: CheckCircle2,
      label: t('workspace.statusLabel'),
      value: t('workspace.statusActive'),
    },
    {
      id: 'products',
      icon: Box,
      label: t('workspace.productsLabel'),
      value: summary?.productCount ?? 0,
    },
    {
      id: 'sales-records',
      icon: ReceiptText,
      label: t('workspace.salesRecordsLabel'),
      value: summary?.salesRecordCount ?? 0,
    },
    {
      id: 'recorded-units',
      icon: BarChart3,
      label: t('workspace.recordedUnitsLabel'),
      value: (summary?.totalUnitsSold ?? 0).toLocaleString('en-US'),
    },
  ]

  return (
    <PageShell
      pageId="business-overview"
      eyebrow={t('workspace.eyebrow')}
      title={businessName}
      description={t('pages.overview.description')}
      badge={business.isSyntheticDemo ? t('common.syntheticDemo') : undefined}
      actions={
        <Link className="button button--ghost" to={BUSINESSES_PATH}>
          {t('pages.overview.manageBusiness')}
        </Link>
      }
    >
      <section
        className="workspace-summary-grid"
        aria-label={t('workspace.summaryAria')}
      >
        {summaryItems.map(({ id, icon: Icon, label, value }) => (
          <article className="workspace-summary-card" key={id}>
            <span className="workspace-summary-card__icon" aria-hidden="true">
              <Icon size={18} strokeWidth={1.8} />
            </span>
            <span className="workspace-summary-card__label">{label}</span>
            <strong className="workspace-summary-card__value">{value}</strong>
          </article>
        ))}
      </section>

      {summary?.period?.start && (
        <p className="page-note">
          {t('workspace.recordedPeriodNote', {
            start: summary.period.start,
            end: summary.period.end,
          })}
        </p>
      )}

      {business.isSyntheticDemo ? (
        <>
          <p className="page-note">{t('workspace.syntheticDemoNote')}</p>
          <p className="page-note">{t('management.pageNotes.seedBusiness')}</p>
        </>
      ) : (
        <p className="page-note">{t('management.pageNotes.userBusiness')}</p>
      )}

      <section className="workspace-shortcuts">
        <h3>{t('pages.overview.shortcutsTitle')}</h3>
        <p>{t('pages.overview.shortcutsNote')}</p>
        <div className="workspace-link-grid">
          {SHORTCUTS.map(({ id, icon: Icon }) => (
            <Link
              className="workspace-link-card"
              key={id}
              to={businessPath(business.id, id)}
            >
              <span className="workspace-link-card__icon" aria-hidden="true">
                <Icon size={18} strokeWidth={1.8} />
              </span>
              <span>{t(`nav.${id}`)}</span>
              <ArrowRight className="directional-icon" size={15} />
            </Link>
          ))}
        </div>
      </section>
    </PageShell>
  )
}
