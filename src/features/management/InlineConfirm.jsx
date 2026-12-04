import { useLanguage } from '../../i18n/useLanguage.js'

export function InlineConfirm({
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  busy = false,
}) {
  const { t } = useLanguage()

  return (
    <div className="inline-confirm" role="alertdialog" aria-label={title}>
      <div className="inline-confirm__copy">
        <strong>{title}</strong>
        {body && <p>{body}</p>}
      </div>
      <div className="inline-confirm__actions">
        <button
          className="button button--ghost"
          type="button"
          onClick={onCancel}
          disabled={busy}
        >
          {cancelLabel ?? t('management.common.cancel')}
        </button>
        <button
          className="button button--danger"
          type="button"
          onClick={onConfirm}
          disabled={busy}
        >
          {confirmLabel ?? t('management.common.delete')}
        </button>
      </div>
    </div>
  )
}
