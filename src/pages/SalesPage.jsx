import { useState } from 'react'
import { Pencil, Plus, ReceiptText, Trash2 } from 'lucide-react'
import { EmptyState } from '../Components/EmptyState.jsx'
import { PageShell } from '../Components/layout/PageShell.jsx'
import {
  EMPTY_SALES_FORM,
  FormActions,
  FormNotice,
  InlineConfirm,
  SelectField,
  TextField,
  buildSalesRecordEntity,
  createSalesRecordFormValues,
  describeStoreError,
  getFieldErrorMessages,
} from '../features/management/index.js'
import { useWorkspace } from '../features/workspace/useWorkspace.js'
import { useLanguage } from '../i18n/useLanguage.js'

export function SalesPage() {
  const { t, language } = useLanguage()
  const {
    activeBusiness,
    products,
    salesRecords,
    recordIds,
    actions,
    canManageData,
  } = useWorkspace()

  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState([])
  const [feedback, setFeedback] = useState(null)
  const [pendingDeleteId, setPendingDeleteId] = useState(null)

  if (!activeBusiness) {
    return null
  }

  const isSeedBusiness = activeBusiness.isSyntheticDemo === true
  const canEdit =
    canManageData && !isSeedBusiness && products.length > 0

  function productName(productId) {
    const product = products.find((candidate) => candidate.id === productId)
    return product
      ? product.name[language] ?? product.name.en
      : productId
  }

  function fieldError(field) {
    return getFieldErrorMessages(errors, field, t).join(' ')
  }

  function openCreateForm() {
    setForm({ mode: 'create', id: null, values: { ...EMPTY_SALES_FORM } })
    setErrors([])
    setFeedback(null)
  }

  function openEditForm(record) {
    setForm({
      mode: 'edit',
      id: record.id,
      values: createSalesRecordFormValues(record),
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
        ? salesRecords.find((record) => record.id === form.id) ?? null
        : null
    const result = buildSalesRecordEntity(form.values, {
      business: activeBusiness,
      products,
      existing,
      existingIds: new Set(recordIds.salesRecords),
    })

    if (!result.valid) {
      setErrors(result.errors)
      setFeedback(null)
      return
    }

    try {
      if (form.mode === 'create') {
        actions.createSalesRecord(result.entity)
      } else {
        actions.updateSalesRecord(form.id, result.entity)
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

  function handleDelete(record) {
    try {
      actions.removeSalesRecord(record.id)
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

  return (
    <PageShell
      pageId="sales"
      eyebrow={t('workspace.eyebrow')}
      title={t('pages.sales.title')}
      description={t('pages.sales.description')}
      badge={isSeedBusiness ? t('common.syntheticDemo') : undefined}
      actions={
        canEdit ? (
          <button
            className="button button--primary"
            type="button"
            onClick={openCreateForm}
          >
            <Plus size={15} /> {t('management.common.addSalesRecord')}
          </button>
        ) : null
      }
    >
      <FormNotice type={feedback?.type}>{feedback?.message}</FormNotice>

      {isSeedBusiness && (
        <p className="page-note">{t('management.pageNotes.seedBusiness')}</p>
      )}

      {!isSeedBusiness && products.length === 0 && (
        <p className="page-note">{t('management.salesForm.noProducts')}</p>
      )}

      {form && canEdit && (
        <section
          className="management-panel"
          aria-label={
            form.mode === 'create'
              ? t('management.salesForm.createTitle')
              : t('management.salesForm.editTitle')
          }
        >
          <div className="management-panel__heading">
            <h3>
              {form.mode === 'create'
                ? t('management.salesForm.createTitle')
                : t('management.salesForm.editTitle')}
            </h3>
          </div>

          <form className="management-form" noValidate onSubmit={handleSubmit}>
            <div className="management-form__grid">
              <SelectField
                id="sales-product"
                label={t('management.fields.product')}
                value={form.values.productId}
                onChange={(value) => updateField('productId', value)}
                error={fieldError('productId')}
                placeholder={t('management.hints.selectProduct')}
                options={products.map((product) => ({
                  value: product.id,
                  label: product.name[language] ?? product.name.en,
                }))}
              />
              <SelectField
                id="sales-granularity"
                label={t('management.fields.granularity')}
                value={form.values.granularity}
                onChange={(value) => updateField('granularity', value)}
                error={fieldError('period.granularity')}
                options={[
                  { value: 'day', label: t('management.granularity.day') },
                  { value: 'week', label: t('management.granularity.week') },
                  { value: 'month', label: t('management.granularity.month') },
                ]}
              />
              <TextField
                id="sales-period-start"
                label={t('management.fields.periodStart')}
                value={form.values.periodStart}
                onChange={(value) => updateField('periodStart', value)}
                error={fieldError('period.start')}
                type="date"
              />
              <TextField
                id="sales-period-end"
                label={t('management.fields.periodEnd')}
                value={form.values.periodEnd}
                onChange={(value) => updateField('periodEnd', value)}
                error={fieldError('period.end')}
                type="date"
              />
              <TextField
                id="sales-units"
                label={t('management.fields.unitsSold')}
                value={form.values.unitsSold}
                onChange={(value) => updateField('unitsSold', value)}
                error={fieldError('unitsSold')}
                hint={t('management.hints.units')}
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
              />
              <TextField
                id="sales-returns"
                label={t('management.fields.returnsUnits')}
                value={form.values.returnsUnits}
                onChange={(value) => updateField('returnsUnits', value)}
                error={fieldError('returnsUnits')}
                hint={t('management.hints.optional')}
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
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
                  ? t('management.salesForm.submitCreate')
                  : t('management.salesForm.submitEdit')}
              </button>
            </FormActions>
          </form>
        </section>
      )}

      {salesRecords.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title={t('pages.sales.emptyTitle')}
          description={
            canEdit
              ? t('pages.sales.emptyBody')
              : isSeedBusiness
                ? t('management.pageNotes.seedBusiness')
                : t('management.salesForm.noProducts')
          }
        />
      ) : (
        <ul className="management-list">
          {salesRecords.map((record) => {
            const recordSource = isSeedBusiness
              ? t('common.syntheticDemo')
              : t('management.common.userRecord')

            return (
              <li className="management-item" key={record.id}>
                <div className="management-item__main">
                  <div className="management-item__title">
                    <strong>{productName(record.productId)}</strong>
                    <span className="record-label">{recordSource}</span>
                  </div>
                  <p className="management-item__meta">
                    {record.period.start} → {record.period.end} ·{' '}
                    {record.unitsSold} {t('common.units')}
                    {record.returnsUnits !== undefined
                      ? ` · ${t('management.fields.returnsUnits')}: ${record.returnsUnits}`
                      : ''}
                  </p>

                  <details className="management-details">
                    <summary>{t('management.common.details')}</summary>
                    <dl>
                      <div>
                        <dt>{t('management.fields.granularity')}</dt>
                        <dd>
                          {t(
                            `management.granularity.${record.period.granularity}`,
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>{t('management.fields.currency')}</dt>
                        <dd>{record.currency}</dd>
                      </div>
                      <div>
                        <dt>{t('management.fields.id')}</dt>
                        <dd>{record.id}</dd>
                      </div>
                    </dl>
                  </details>
                </div>

                <div className="management-item__actions">
                  {canEdit ? (
                    <>
                      <button
                        className="button button--ghost button--small"
                        type="button"
                        onClick={() => openEditForm(record)}
                      >
                        <Pencil size={13} /> {t('management.common.edit')}
                      </button>
                      <button
                        className="button button--ghost button--small"
                        type="button"
                        onClick={() => setPendingDeleteId(record.id)}
                      >
                        <Trash2 size={13} /> {t('management.common.delete')}
                      </button>
                    </>
                  ) : (
                    <span className="read-only-note">
                      {isSeedBusiness
                        ? t('management.common.readOnlyDemo')
                        : t('management.salesForm.noProducts')}
                    </span>
                  )}
                </div>

                {pendingDeleteId === record.id && (
                  <InlineConfirm
                    title={t('management.common.confirmDeleteTitle', {
                      name: productName(record.productId),
                    })}
                    body={t('management.common.confirmDeleteBody')}
                    confirmLabel={t('management.common.confirmDeleteAction')}
                    onConfirm={() => handleDelete(record)}
                    onCancel={() => setPendingDeleteId(null)}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}

      <p className="page-note">
        {canManageData
          ? t('management.common.savedLocally')
          : t('management.common.storageUnavailable')}
      </p>
    </PageShell>
  )
}
