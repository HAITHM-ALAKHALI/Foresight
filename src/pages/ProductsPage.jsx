import { useState } from 'react'
import { Box, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { EmptyState } from '../Components/EmptyState.jsx'
import { PageShell } from '../Components/layout/PageShell.jsx'
import {
  EMPTY_PRODUCT_FORM,
  FeedbackNotice,
  FormActions,
  InlineConfirm,
  TextField,
  buildProductEntity,
  createProductFormValues,
  getFieldErrorMessages,
} from '../features/management/index.js'
import { BusinessPriceSimulator } from '../features/simulation/components/BusinessPriceSimulator.jsx'
import { useWorkspace } from '../features/workspace/useWorkspace.js'
import { useLanguage } from '../i18n/useLanguage.js'
import { formatCurrency } from '../utils/formatCurrency.js'

export function ProductsPage() {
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
  const [simulationSelection, setSimulationSelection] = useState(null)

  if (!activeBusiness) {
    return null
  }

  const isSeedBusiness = activeBusiness.isSyntheticDemo === true
  const canEdit = canManageData && !isSeedBusiness
  const currency = activeBusiness.baseCurrency
  const simulationProductId =
    simulationSelection?.businessId === activeBusiness.id &&
    products.some((product) => product.id === simulationSelection.productId)
      ? simulationSelection.productId
      : null

  function openSimulation(productId) {
    setSimulationSelection({ businessId: activeBusiness.id, productId })
  }

  function closeSimulation() {
    setSimulationSelection(null)
  }

  function fieldError(field) {
    return getFieldErrorMessages(errors, field, t).join(' ')
  }

  function openCreateForm() {
    setForm({ mode: 'create', id: null, values: { ...EMPTY_PRODUCT_FORM } })
    setErrors([])
    setFeedback(null)
  }

  function openEditForm(product) {
    setForm({
      mode: 'edit',
      id: product.id,
      values: createProductFormValues(product),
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
        ? products.find((product) => product.id === form.id) ?? null
        : null
    const result = buildProductEntity(form.values, {
      business: activeBusiness,
      existing,
      existingIds: new Set(recordIds.products),
    })

    if (!result.valid) {
      setErrors(result.errors)
      setFeedback(null)
      return
    }

    try {
      if (form.mode === 'create') {
        actions.createProduct(result.entity)
      } else {
        actions.updateProduct(form.id, result.entity)
      }

      setFeedback({
        type: 'success',
        messageKey:
          form.mode === 'create'
            ? 'management.common.successCreated'
            : 'management.common.successUpdated',
      })
      setForm(null)
      setErrors([])
    } catch (error) {
      setFeedback({
        type: 'error',
        error,
      })
    }
  }

  function handleDelete(product) {
    try {
      actions.removeProduct(product.id)
      setPendingDeleteId(null)
      setFeedback({
        type: 'success',
        messageKey: 'management.common.successDeleted',
      })
    } catch (error) {
      setPendingDeleteId(null)
      setFeedback({
        type: 'error',
        error,
      })
    }
  }

  return (
    <PageShell
      pageId="products"
      eyebrow={t('workspace.eyebrow')}
      title={t('pages.products.title')}
      description={t('pages.products.description')}
      badge={
        isSeedBusiness ? t('common.syntheticDemo') : undefined
      }
      actions={
        canEdit ? (
          <button
            className="button button--primary"
            type="button"
            onClick={openCreateForm}
          >
            <Plus size={15} /> {t('management.common.addProduct')}
          </button>
        ) : null
      }
    >
      <FeedbackNotice feedback={feedback} />

      {simulationProductId && (
        <BusinessPriceSimulator
          business={activeBusiness}
          products={products}
          salesRecords={salesRecords}
          selectedProductId={simulationProductId}
          onSelectProduct={openSimulation}
          onClose={closeSimulation}
        />
      )}

      {isSeedBusiness && (
        <p className="page-note">{t('management.pageNotes.seedBusiness')}</p>
      )}

      {form && canEdit && (
        <section
          className="management-panel"
          aria-label={
            form.mode === 'create'
              ? t('management.productForm.createTitle')
              : t('management.productForm.editTitle')
          }
        >
          <div className="management-panel__heading">
            <h3>
              {form.mode === 'create'
                ? t('management.productForm.createTitle')
                : t('management.productForm.editTitle')}
            </h3>
          </div>

          <form className="management-form" noValidate onSubmit={handleSubmit}>
            <div className="management-form__grid">
              <TextField
                id="product-sku"
                label={t('management.fields.sku')}
                value={form.values.sku}
                onChange={(value) => updateField('sku', value)}
                error={fieldError('sku')}
                hint={t('management.hints.sku')}
              />
              <TextField
                id="product-name-en"
                label={t('management.fields.nameEn')}
                value={form.values.nameEn}
                onChange={(value) => updateField('nameEn', value)}
                error={fieldError('name.en')}
              />
              <TextField
                id="product-name-ar"
                label={t('management.fields.nameAr')}
                value={form.values.nameAr}
                onChange={(value) => updateField('nameAr', value)}
                error={fieldError('name.ar')}
                hint={t('management.hints.nameAr')}
              />
              <TextField
                id="product-category-en"
                label={t('management.fields.categoryEn')}
                value={form.values.categoryEn}
                onChange={(value) => updateField('categoryEn', value)}
                error={fieldError('category.en')}
                hint={t('management.hints.optional')}
              />
              <TextField
                id="product-category-ar"
                label={t('management.fields.categoryAr')}
                value={form.values.categoryAr}
                onChange={(value) => updateField('categoryAr', value)}
                error={fieldError('category.ar')}
                hint={t('management.hints.optional')}
              />
              <TextField
                id="product-price"
                label={t('management.fields.price', { currency })}
                value={form.values.price}
                onChange={(value) => updateField('price', value)}
                error={fieldError('price.amount')}
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
              />
              <TextField
                id="product-unit-cost"
                label={t('management.fields.unitCost', { currency })}
                value={form.values.unitCost}
                onChange={(value) => updateField('unitCost', value)}
                error={fieldError('unitCost.amount')}
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
              />
              <TextField
                id="product-suggested-price"
                label={t('management.fields.suggestedPrice', { currency })}
                value={form.values.suggestedPrice}
                onChange={(value) => updateField('suggestedPrice', value)}
                error={fieldError('suggestedPrice.amount')}
                hint={t('management.hints.optional')}
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
              />
              <TextField
                id="product-elasticity"
                label={t('management.fields.priceElasticity')}
                value={form.values.priceElasticity}
                onChange={(value) => updateField('priceElasticity', value)}
                error={fieldError('priceElasticity')}
                hint={t('management.hints.elasticity')}
                type="number"
                step="0.01"
                inputMode="decimal"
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
                  ? t('management.productForm.submitCreate')
                  : t('management.productForm.submitEdit')}
              </button>
            </FormActions>
          </form>
        </section>
      )}

      {products.length === 0 ? (
        <EmptyState
          icon={Box}
          title={t('pages.products.emptyTitle')}
          description={
            canEdit
              ? t('pages.products.emptyBody')
              : t('management.pageNotes.seedBusiness')
          }
        />
      ) : (
        <ul className="management-list">
          {products.map((product) => {
            const productName = product.name[language] ?? product.name.en
            const category = product.category
              ? product.category[language] ?? product.category.en
              : '—'

            return (
              <li className="management-item" key={product.id}>
                <div className="management-item__main">
                  <div className="management-item__title">
                    <strong>{productName}</strong>
                    <span className="record-label">
                      {isSeedBusiness
                        ? t('common.syntheticDemo')
                        : t('management.common.userRecord')}
                    </span>
                  </div>
                  <p className="management-item__meta">
                    {product.sku} · {category} ·{' '}
                    {formatCurrency(product.price.amount, {
                      currency: product.price.currency,
                    })}{' '}
                    · {t('management.fields.unitCost', { currency })}:{' '}
                    {formatCurrency(product.unitCost.amount, {
                      currency: product.unitCost.currency,
                    })}
                  </p>

                  <details className="management-details">
                    <summary>{t('management.common.details')}</summary>
                    <dl>
                      <div>
                        <dt>{t('management.fields.suggestedPrice', { currency })}</dt>
                        <dd>
                          {product.suggestedPrice
                            ? formatCurrency(product.suggestedPrice.amount, {
                                currency: product.suggestedPrice.currency,
                              })
                            : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt>{t('management.fields.priceElasticity')}</dt>
                        <dd>
                          {product.priceElasticity === undefined
                            ? '—'
                            : product.priceElasticity}
                        </dd>
                      </div>
                      <div>
                        <dt>{t('management.fields.id')}</dt>
                        <dd>{product.id}</dd>
                      </div>
                    </dl>
                  </details>
                </div>

                <div className="management-item__actions">
                  <button
                    className="button button--ghost button--small"
                    type="button"
                    onClick={() => openSimulation(product.id)}
                    aria-label={t('simulationPanel.actionAria', {
                      product: productName,
                    })}
                    data-action="simulate-price"
                  >
                    <SlidersHorizontal size={13} /> {t('simulationPanel.action')}
                  </button>
                  {canEdit ? (
                    <>
                      <button
                        className="button button--ghost button--small"
                        type="button"
                        onClick={() => openEditForm(product)}
                      >
                        <Pencil size={13} /> {t('management.common.edit')}
                      </button>
                      <button
                        className="button button--ghost button--small"
                        type="button"
                        onClick={() => setPendingDeleteId(product.id)}
                      >
                        <Trash2 size={13} /> {t('management.common.delete')}
                      </button>
                    </>
                  ) : (
                    <span className="read-only-note">
                      {t('management.common.readOnlyDemo')}
                    </span>
                  )}
                </div>

                {pendingDeleteId === product.id && (
                  <InlineConfirm
                    title={t('management.common.confirmDeleteTitle', {
                      name: productName,
                    })}
                    body={t('management.common.confirmDeleteBody')}
                    confirmLabel={t('management.common.confirmDeleteAction')}
                    onConfirm={() => handleDelete(product)}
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
