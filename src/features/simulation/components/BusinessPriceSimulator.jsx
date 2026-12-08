import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { DEFAULT_PRICE_ELASTICITY } from '../../../data/reference/coffeeBenchmark.js'
import { isSupportedPriceElasticity } from '../../../domain/validation.js'
import { useLanguage } from '../../../i18n/useLanguage.js'
import { formatQuantity } from '../../../utils/formatSimulationMetrics.js'
import {
  buildSimulationWorkbench,
  getDefaultSimulationProposedPrice,
  localizeWorkbenchProducts,
  resolveSimulationProduct,
} from '../domain/simulationSelection.js'
import { PricingSimulator } from './PricingSimulator.jsx'

const MANUAL_BASELINE_FIELD_ID = 'business-simulation-monthly-units'

function formatFinite(value, formatter = formatQuantity) {
  return typeof value === 'number' && Number.isFinite(value)
    ? formatter(value)
    : null
}

function isBlank(value) {
  return typeof value !== 'string' || value.trim() === ''
}

function BaselineSummary({ baseline, resolution, elasticitySource, priceElasticity }) {
  const { t } = useLanguage()
  const source = resolution.ok
    ? t(`simulationPanel.baseline.sources.${resolution.product.baselineInput.source}`)
    : t('simulationPanel.baseline.sources.unavailable')
  const confidence = t(
    `simulationPanel.baseline.confidenceLevels.${baseline.confidence}`,
    {},
    t('simulationPanel.baseline.confidenceLevels.none'),
  )
  const monthlyUnits =
    formatFinite(
      resolution.ok ? resolution.product.monthlySales : baseline.monthlyUnits,
    ) ?? t('simulationPanel.baseline.sources.unavailable')
  const months = formatFinite(baseline.coverage?.spanMonths)
  const elasticityIsSupported =
    elasticitySource !== 'supplied' ||
    isSupportedPriceElasticity(priceElasticity)

  return (
    <div className="simulation-panel__baseline">
      <div className="simulation-panel__baseline-head">
        <h4>{t('simulationPanel.baseline.title')}</h4>
        <span className="record-label">{source}</span>
      </div>

      <dl className="simulation-panel__baseline-grid">
        <div>
          <dt>{t('simulationPanel.baseline.sourceLabel')}</dt>
          <dd>{source}</dd>
        </div>
        <div>
          <dt>{t('simulationPanel.baseline.monthlyUnits')}</dt>
          <dd>{monthlyUnits}</dd>
        </div>
        <div>
          <dt>{t('simulationPanel.baseline.confidenceLabel')}</dt>
          <dd>{confidence}</dd>
        </div>
        <div>
          <dt>{t('simulationPanel.baseline.coverage')}</dt>
          <dd>
            {baseline.coverage?.earliest && baseline.coverage?.latest
              ? t('simulationPanel.baseline.coverageValue', {
                  start: baseline.coverage.earliest,
                  end: baseline.coverage.latest,
                  records: baseline.totals?.recordCount ?? 0,
                  months: months ?? '—',
                })
              : t('simulationPanel.baseline.sources.unavailable')}
          </dd>
        </div>
      </dl>

      {baseline.warnings.length > 0 && (
        <>
          <p className="simulation-panel__warning-title">
            {t('simulationPanel.baseline.warningTitle')}
          </p>
          <ul className="simulation-panel__warnings">
            {baseline.warnings.map((warning) => (
              <li key={warning.code}>
                {t(
                  `simulationPanel.warnings.${warning.code}`,
                  {},
                  t('simulationPanel.warnings.unknown'),
                )}
                {warning.recordIds.length > 0
                  ? ` ${t('simulationPanel.baseline.affectedRecords', {
                      count: warning.recordIds.length,
                    })}`
                  : ''}
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="page-note">{t('simulationPanel.baseline.returnsNote')}</p>
      <p className="page-note">{t('simulationPanel.baseline.disclaimer')}</p>
      <p className="simulation-panel__elasticity">
        {elasticitySource === 'supplied'
          ? elasticityIsSupported
            ? t('simulationPanel.elasticity.supplied', {
                elasticity: priceElasticity,
              })
            : t('simulationPanel.elasticity.invalid', {
                elasticity: priceElasticity,
              })
          : t('simulationPanel.elasticity.assumed', {
              elasticity: DEFAULT_PRICE_ELASTICITY,
            })}
      </p>
    </div>
  )
}

function BusinessPriceSimulatorPanel({
  selectedProduct,
  localizedProducts,
  onSelectProduct,
  onClose,
}) {
  const { t } = useLanguage()
  const [manualBaselineInput, setManualBaselineInput] = useState('')
  const [proposedPriceInput, setProposedPriceInput] = useState(() =>
    getDefaultSimulationProposedPrice(selectedProduct),
  )

  const resolution = useMemo(
    () =>
      resolveSimulationProduct(selectedProduct, {
        manualMonthlyUnits: isBlank(manualBaselineInput)
          ? undefined
          : manualBaselineInput,
      }),
    [selectedProduct, manualBaselineInput],
  )

  const simulationProducts = useMemo(
    () =>
      localizedProducts.flatMap((product) => {
        if (product.id === selectedProduct.id) {
          return resolution.ok ? [resolution.product] : []
        }

        const candidate = resolveSimulationProduct(product)
        return candidate.ok ? [candidate.product] : []
      }),
    [localizedProducts, selectedProduct.id, resolution],
  )

  const manualWasProvided = !isBlank(manualBaselineInput)
  const showManualBaseline =
    selectedProduct.requiresManualBaseline ||
    manualWasProvided ||
    resolution.reason === 'manual_baseline_invalid'
  const manualInvalid = resolution.reason === 'manual_baseline_invalid'

  return (
    <section
      className="management-panel simulation-panel"
      aria-labelledby="business-simulation-heading"
    >
      <div className="simulation-panel__head">
        <div>
          <span className="eyebrow">{t('simulationPanel.eyebrow')}</span>
          <h3 id="business-simulation-heading">
            {t('simulationPanel.title', { product: selectedProduct.name })}
          </h3>
        </div>
        <button
          className="button button--ghost button--small"
          type="button"
          onClick={onClose}
        >
          <X size={14} /> {t('simulationPanel.close')}
        </button>
      </div>

      <BaselineSummary
        baseline={selectedProduct.baseline}
        resolution={resolution}
        elasticitySource={selectedProduct.elasticitySource}
        priceElasticity={selectedProduct.priceElasticity}
      />

      {showManualBaseline && (
        <div className="simulation-panel__manual">
          <h4>{t('simulationPanel.manual.title')}</h4>
          <p>{t('simulationPanel.manual.body')}</p>
          <div className="form-field">
            <label htmlFor={MANUAL_BASELINE_FIELD_ID}>
              {t('simulationPanel.manual.label')}
            </label>
            <input
              id={MANUAL_BASELINE_FIELD_ID}
              className={`form-input${manualInvalid ? ' form-input--invalid' : ''}`}
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              value={manualBaselineInput}
              placeholder={t('simulationPanel.manual.placeholder')}
              aria-invalid={manualInvalid}
              aria-describedby={
                manualInvalid
                  ? `${MANUAL_BASELINE_FIELD_ID}-hint ${MANUAL_BASELINE_FIELD_ID}-error`
                  : `${MANUAL_BASELINE_FIELD_ID}-hint`
              }
              onChange={(event) => setManualBaselineInput(event.target.value)}
            />
            <p
              className="form-field__hint"
              id={`${MANUAL_BASELINE_FIELD_ID}-hint`}
            >
              {t('simulationPanel.manual.hint')}
            </p>
            {manualInvalid && (
              <p
                className="form-field__error"
                id={`${MANUAL_BASELINE_FIELD_ID}-error`}
              >
                {t('simulationPanel.manual.invalid')}
              </p>
            )}
          </div>
        </div>
      )}

      {resolution.ok ? (
        <PricingSimulator
          products={simulationProducts}
          selectedProduct={resolution.product}
          proposedPriceInput={proposedPriceInput}
          storeCurrency={selectedProduct.currency}
          onSelectProduct={(product) => onSelectProduct(product.id)}
          onChangeProposedPrice={setProposedPriceInput}
          catalogGroupLabel={t('simulationPanel.catalogGroup')}
          sectionId="business-price-simulation"
        />
      ) : (
        !showManualBaseline && (
          <p className="page-note">{t('simulationPanel.required.product')}</p>
        )
      )}
    </section>
  )
}

/**
 * Business-scoped pricing simulation wrapper. It maps the active business's
 * products and sales records through the existing workbench adapter, asks for
 * a manual monthly baseline when the records cannot support one, and hands only
 * simulator-ready products to the existing PricingSimulator.
 */
export function BusinessPriceSimulator({
  business,
  products,
  salesRecords,
  selectedProductId,
  onSelectProduct,
  onClose,
}) {
  const { t, language } = useLanguage()
  const businessId = business?.id

  const workbench = useMemo(() => {
    if (!businessId) {
      return { businessId: null, products: [] }
    }

    return buildSimulationWorkbench(products, salesRecords, {
      businessId,
    })
  }, [businessId, products, salesRecords])

  const localizedProducts = useMemo(
    () => localizeWorkbenchProducts(workbench.products, language),
    [workbench.products, language],
  )

  const selectedProduct =
    localizedProducts.find((product) => product.id === selectedProductId) ?? null

  if (!selectedProduct) {
    return (
      <section className="management-panel simulation-panel">
        <div className="simulation-panel__head">
          <p className="page-note">
            {localizedProducts.length === 0
              ? t('simulationPanel.noProducts')
              : t('simulationPanel.required.product')}
          </p>
          <button
            className="button button--ghost button--small"
            type="button"
            onClick={onClose}
          >
            <X size={14} /> {t('simulationPanel.close')}
          </button>
        </div>
      </section>
    )
  }

  return (
    <BusinessPriceSimulatorPanel
      key={selectedProduct.id}
      selectedProduct={selectedProduct}
      localizedProducts={localizedProducts}
      onSelectProduct={onSelectProduct}
      onClose={onClose}
    />
  )
}
