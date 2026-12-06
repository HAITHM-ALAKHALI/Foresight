import { Link } from 'react-router-dom'
import { PageShell } from '../Components/layout/PageShell.jsx'
import {
  BUSINESSES_PATH,
  DASHBOARD_PATH,
} from '../features/workspace/workspaceRoutes.js'
import { useLanguage } from '../i18n/useLanguage.js'

export function NotFoundPage() {
  const { t } = useLanguage()

  return (
    <PageShell
      pageId="not-found"
      eyebrow={t('notFound.eyebrow')}
      title={t('notFound.title')}
      description={t('notFound.body')}
      actions={
        <>
          <Link className="button button--primary" to={DASHBOARD_PATH}>
            {t('notFound.backHome')}
          </Link>
          <Link className="button button--ghost" to={BUSINESSES_PATH}>
            {t('notFound.backBusinesses')}
          </Link>
        </>
      }
    />
  )
}

export function BusinessNotFoundPage({ businessId }) {
  const { t } = useLanguage()

  return (
    <PageShell
      pageId="business-not-found"
      eyebrow={t('notFound.businessEyebrow')}
      title={t('notFound.businessTitle')}
      description={t('notFound.businessBody')}
      actions={
        <>
          <Link className="button button--primary" to={DASHBOARD_PATH}>
            {t('notFound.backHome')}
          </Link>
          <Link className="button button--ghost" to={BUSINESSES_PATH}>
            {t('notFound.backBusinesses')}
          </Link>
        </>
      }
    >
      {businessId && (
        <p className="page-code">
          <code>{businessId}</code>
        </p>
      )}
    </PageShell>
  )
}
