import {
  Box,
  ReceiptText,
  Settings2,
  Sparkles,
} from 'lucide-react'
import { EmptyState } from '../Components/EmptyState.jsx'
import { PageShell } from '../Components/layout/PageShell.jsx'
import { useLanguage } from '../i18n/useLanguage.js'

const SECTIONS = {
  products: {
    icon: Box,
    title: 'pages.products.title',
    description: 'pages.products.description',
    emptyTitle: 'pages.products.emptyTitle',
    emptyBody: 'pages.products.emptyBody',
  },
  sales: {
    icon: ReceiptText,
    title: 'pages.sales.title',
    description: 'pages.sales.description',
    emptyTitle: 'pages.sales.emptyTitle',
    emptyBody: 'pages.sales.emptyBody',
  },
  scenarios: {
    icon: Sparkles,
    title: 'pages.scenarios.title',
    description: 'pages.scenarios.description',
    emptyTitle: 'pages.scenarios.emptyTitle',
    emptyBody: 'pages.scenarios.emptyBody',
  },
  settings: {
    icon: Settings2,
    title: 'pages.settings.title',
    description: 'pages.settings.description',
    emptyTitle: 'pages.settings.emptyTitle',
    emptyBody: 'pages.settings.emptyBody',
  },
}

export function WorkspacePlaceholderPage({ section }) {
  const { t } = useLanguage()
  const config = SECTIONS[section]

  if (!config) {
    return null
  }

  return (
    <PageShell
      pageId={section}
      eyebrow={t('workspace.eyebrow')}
      title={t(config.title)}
      description={t(config.description)}
    >
      <EmptyState
        icon={config.icon}
        badge={t('common.comingSoon')}
        title={t(config.emptyTitle)}
        description={t(config.emptyBody)}
      />
    </PageShell>
  )
}
