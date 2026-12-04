import { useState } from 'react'
import {
  ArrowRight,
  Building2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../Components/EmptyState.jsx'
import { PageShell } from '../Components/layout/PageShell.jsx'
import {
  EMPTY_BUSINESS_FORM,
  FormActions,
  FormNotice,
  InlineConfirm,
  SelectField,
  TextField,
  buildBusinessEntity,
  createBusinessFormValues,
  describeStoreError,
  getFieldErrorMessages,
} from '../features/management/index.js'
import { localizeBusinessProfile } from '../features/workspace/businessDisplay.js'
import { useWorkspace } from '../features/workspace/useWorkspace.js'
import { businessPath } from '../features/workspace/workspaceRoutes.js'
import { useLanguage } from '../i18n/useLanguage.js'

const CURRENCY_OPTIONS = [
  'USD',
  'EUR',
  'CAD',
  'GBP',
  'AED',
  'SAR',
  'YER',
  'JPY',
  'CNY',
  'AUD',
  'INR',
  'BRL',
]

export function BusinessesPage() {
  const { t, language } = useLanguage()
  const {
    businesses,
    activeBusiness,
    businessSummaries,
    recordIds,
    actions,
    canManageData,
    storageAvailable,
  } = useWorkspace()

  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState([])
  const [feedback, setFeedback] = useState(null)
  const [pendingDeleteId, setPendingDeleteId] = useState(null)

  function fieldError(field) {
    return getFieldErrorMessages(errors, field, t).join(' ')
  }

  function openCreateForm() {
    setForm({ mode: 'create', id: null, values: { ...EMPTY_BUSINESS_FORM } })
    setErrors([])
    setFeedback(null)
  }

  function openEditForm(business) {
    setForm({
      mode: 'edit',
      id: business.id,
      values: createBusinessFormValues(business),
    })
    setErrors([])
    setFeedback(null)
  }

  function closeForm() {
    setForm(null)
    setErrors([])
  }

  function updateField(field, value) {
    setForm((current) =>
      current
        ? { ...current, values: { ...current.values, [field]: value } }
        : current,
    )
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!form) {
      return
    }

    const existing =
      form.mode === 'edit'
        ? businesses.find((business) => business.id === form.id) ?? null
        : null
    const result = buildBusinessEntity(form.values, {
      existing,
      existingIds: new Set(recordIds.businesses),
    })

    if (!result.valid) {
      setErrors(result.errors)
      setFeedback(null)
      return
    }

    try {
      if (form.mode === 'create') {
        actions.createBusiness(result.entity)
      } else {
        actions.updateBusiness(form.id, result.entity)
      }

      setFeedback({
        type: 'success',
        message:
          form.mode === 'create'
            ? t('management.common.successCreated')
            : t('management.common.successUpdated'),
      })
      setForm(null)
      setErrors([])
    } catch (error) {
      setFeedback({
        type: 'error',
        message: describeStoreError(error, t),
      })
    }
  }

  function handleDelete(business) {
    try {
      actions.removeBusiness(business.id)
      setPendingDeleteId(null)
      setFeedback({
        type: 'success',
        message: t('management.common.successDeleted'),
      })
    } catch (error) {
      setPendingDeleteId(null)
      setFeedback({
        type: 'error',
        message: describeStoreError(error, t),
      })
    }
  }

  const editingBusiness =
    form?.mode === 'edit'
      ? businesses.find((business) => business.id === form.id) ?? null
      : null
  const editSummary = editingBusiness
    ? businessSummaries[editingBusiness.id]
    : null
  const currencyLocked = Boolean(
    editSummary && (editSummary.productCount > 0 || editSummary.salesRecordCount > 0),
  )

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
      actions={
        canManageData ? (
          <button
            className="button button--primary"
            type="button"
            onClick={openCreateForm}
          >
            <Plus size={15} /> {t('management.common.addBusiness')}
          </button>
        ) : null
      }
    >
      <FormNotice type={feedback?.type}>{feedback?.message}</FormNotice>

      {form && (
        <section
          className="management-panel"
          aria-label={
            form.mode === 'create'
              ? t('management.businessForm.createTitle')
              : t('management.businessForm.editTitle')
          }
        >
          <div className="management-panel__heading">
            <h3>
              {form.mode === 'create'
                ? t('management.businessForm.createTitle')
                : t('management.businessForm.editTitle')}
            </h3>
          </div>

          <form className="management-form" noValidate onSubmit={handleSubmit}>
            <div className="management-form__grid">
              <TextField
                id="business-name-en"
                label={t('management.fields.nameEn')}
                value={form.values.nameEn}
                onChange={(value) => updateField('nameEn', value)}
                error={fieldError('name.en')}
                hint={t('management.hints.nameEn')}
              />
              <TextField
                id="business-name-ar"
                label={t('management.fields.nameAr')}
                value={form.values.nameAr}
                onChange={(value) => updateField('nameAr', value)}
                error={fieldError('name.ar')}
                hint={t('management.hints.nameAr')}
              />
              <SelectField
                id="business-currency"
                label={t('management.fields.baseCurrency')}
                value={form.values.baseCurrency}
                onChange={(value) => updateField('baseCurrency', value)}
                error={fieldError('baseCurrency')}
                hint={
                  currencyLocked
                    ? t('management.hints.currencyLocked')
                    : undefined
                }
                options={CURRENCY_OPTIONS.map((code) => ({
                  value: code,
                  label: code,
                }))}
                disabled={currencyLocked}
              />
              <TextField
                id="business-location"
                label={t('management.fields.location')}
                value={form.values.location}
                onChange={(value) => updateField('location', value)}
                error={fieldError('profile.location.label')}
              />
              <TextField
                id="business-owner"
                label={t('management.fields.ownerName')}
                value={form.values.ownerName}
                onChange={(value) => updateField('ownerName', value)}
                error={fieldError('profile.ownerName')}
              />
            </div>

            <FormActions>
              <button
                className="button button--ghost"
                type="button"
                onClick={closeForm}
              >
                {t('management.common.cancel')}
              </button>
              <button className="button button--primary" type="submit">
                {form.mode === 'create'
                  ? t('management.businessForm.submitCreate')
                  : t('management.businessForm.submitEdit')}
              </button>
            </FormActions>
          </form>
        </section>
      )}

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
            const summary = businessSummaries[business.id]
            const isSeed = business.isSyntheticDemo === true

            return (
              <li className="business-item" key={business.id}>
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
                      {isSeed ? (
                        <span className="demo-label">
                          {t('common.syntheticDemo')}
                        </span>
                      ) : (
                        <span className="record-label">
                          {t('management.common.userRecord')}
                        </span>
                      )}
                    </strong>
                    <small>
                      <MapPin size={13} aria-hidden="true" /> {location} ·{' '}
                      {business.baseCurrency}
                      {summary &&
                        ` · ${summary.productCount} ${t('management.common.summaryProducts')}`}
                      {summary &&
                        ` · ${summary.salesRecordCount} ${t('management.common.summarySalesRecords')}`}
                    </small>
                  </span>
                  <span className="business-card__status">
                    {isCurrent
                      ? t('pages.businesses.current')
                      : t('pages.businesses.open')}
                  </span>
                  <ArrowRight className="directional-icon" size={16} />
                </Link>

                <div className="business-card__actions">
                  {isSeed ? (
                    <span className="read-only-note">
                      {t('management.common.readOnlyDemo')}
                    </span>
                  ) : (
                    <>
                      <button
                        className="button button--ghost button--small"
                        type="button"
                        onClick={() => openEditForm(business)}
                      >
                        <Pencil size={13} /> {t('management.common.edit')}
                      </button>
                      <button
                        className="button button--ghost button--small"
                        type="button"
                        onClick={() => setPendingDeleteId(business.id)}
                      >
                        <Trash2 size={13} /> {t('management.common.delete')}
                      </button>
                    </>
                  )}
                </div>

                {pendingDeleteId === business.id && (
                  <InlineConfirm
                    title={t('management.common.confirmDeleteTitle', {
                      name: businessName,
                    })}
                    body={t('management.common.confirmDeleteBody')}
                    confirmLabel={t('management.common.confirmDeleteAction')}
                    onConfirm={() => handleDelete(business)}
                    onCancel={() => setPendingDeleteId(null)}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}

      <p className="page-note">
        {storageAvailable
          ? t('management.common.savedLocally')
          : t('management.common.storageUnavailable')}
      </p>
      <p className="page-note">{t('pages.businesses.footer')}</p>
    </PageShell>
  )
}
