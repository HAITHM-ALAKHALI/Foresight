import { useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { describeStoreError } from '../../features/management/formErrors.js'
import { InlineConfirm } from '../../features/management/InlineConfirm.jsx'
import { useWorkspace } from '../../features/workspace/useWorkspace.js'
import { useLanguage } from '../../i18n/useLanguage.js'

export function DataStatusBanner() {
  const { t } = useLanguage()
  const {
    dataStatus,
    dataError,
    persistenceError,
    resetLocalData,
  } = useWorkspace()
  const [confirmingReset, setConfirmingReset] = useState(false)
  const [resetError, setResetError] = useState(null)
  const [dismissedPersistenceMessage, setDismissedPersistenceMessage] =
    useState(null)

  const isLocked = dataStatus === 'corrupt' || dataStatus === 'incompatible'

  function handleReset() {
    try {
      resetLocalData()
      setConfirmingReset(false)
      setResetError(null)
    } catch (error) {
      setResetError(describeStoreError(error, t))
    }
  }

  if (isLocked) {
    const title =
      dataStatus === 'incompatible'
        ? t('management.dataStatus.incompatibleTitle')
        : t('management.dataStatus.corruptTitle')
    const body =
      dataStatus === 'incompatible'
        ? t('management.dataStatus.incompatibleBody')
        : t('management.dataStatus.corruptBody')

    return (
      <section className="data-status-banner data-status-banner--error" role="alert">
        <span className="data-status-banner__icon" aria-hidden="true">
          <AlertTriangle size={18} />
        </span>
        <div className="data-status-banner__copy">
          <strong>{title}</strong>
          <p>{body}</p>
          {dataError?.message && (
            <p className="data-status-banner__detail">{dataError.message}</p>
          )}
          <p>{t('management.dataStatus.resetHint')}</p>
          {resetError && (
            <p className="data-status-banner__detail" role="alert">
              {resetError}
            </p>
          )}
          {confirmingReset && (
            <InlineConfirm
              title={t('management.common.confirmResetTitle')}
              body={t('management.common.confirmResetBody')}
              confirmLabel={t('management.common.confirmResetAction')}
              cancelLabel={t('management.dataStatus.keep')}
              onConfirm={handleReset}
              onCancel={() => setConfirmingReset(false)}
            />
          )}
        </div>
        {!confirmingReset && (
          <button
            className="button button--ghost"
            type="button"
            onClick={() => setConfirmingReset(true)}
          >
            {t('management.dataStatus.reset')}
          </button>
        )}
      </section>
    )
  }

  if (
    persistenceError &&
    dismissedPersistenceMessage !== persistenceError.message
  ) {
    return (
      <section
        className="data-status-banner data-status-banner--warning"
        role="status"
      >
        <span className="data-status-banner__icon" aria-hidden="true">
          <AlertTriangle size={18} />
        </span>
        <div className="data-status-banner__copy">
          <strong>{t('management.dataStatus.saveFailedTitle')}</strong>
          <p>{persistenceError.message}</p>
        </div>
        <button
          className="data-status-banner__close"
          type="button"
          aria-label={t('management.common.dismiss')}
          onClick={() =>
            setDismissedPersistenceMessage(persistenceError.message)
          }
        >
          <X size={16} />
        </button>
      </section>
    )
  }

  return null
}
