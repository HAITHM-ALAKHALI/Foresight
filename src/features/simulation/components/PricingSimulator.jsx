import { useState } from 'react'
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import { DEFAULT_PRICE_ELASTICITY } from '../../../data/reference/coffeeBenchmark.js'
import { isSupportedPriceElasticity } from '../../../domain/validation.js'
import { useLanguage } from '../../../i18n/useLanguage.js'
import { formatCurrency } from '../../../utils/formatCurrency.js'
import {
  formatPercentage,
  formatQuantity,
  formatSignedCurrency,
} from '../../../utils/formatSimulationMetrics.js'
import { calculateScenarioMetrics } from '../domain/simulatePriceChange.js'
import {
  INITIAL_SIMULATION_RUN_STATE,
  clearSimulationError,
  getVisibleSimulationError,
  getVisibleSimulationResult,
  isSimulationResultStale,
  runSimulation,
} from '../domain/simulationRun.js'
import { ScenarioComparisonChart } from './ScenarioComparisonChart.jsx'
import { DemandDifference } from './DemandDifference.jsx'
import { SimulationAssumptions } from './SimulationAssumptions.jsx'

const PRICE_PRESET_MULTIPLIERS = [
  { id: 'minus15', ratio: 0.85 },
  { id: 'minus10', ratio: 0.9 },
  { id: 'minus5', ratio: 0.95 },
  { id: 'current', ratio: 1 },
  { id: 'plus10', ratio: 1.1 },
  { id: 'plus15', ratio: 1.15 },
  { id: 'plus20', ratio: 1.2 },
]

const ERROR_KEYS = {
  invalid_product: 'simulator.errors.invalidProduct',
  empty: 'simulator.errors.empty',
  not_a_number: 'simulator.errors.notANumber',
  non_positive: 'simulator.errors.nonPositive',
  invalid_elasticity: 'simulator.errors.invalidElasticity',
  calculation: 'simulator.errors.calculation',
}

function DirectionIcon({ direction }) {
  if (direction === 'increase') {
    return <ArrowUpRight size={14} aria-hidden="true" />
  }
  if (direction === 'decrease') {
    return <ArrowDownRight size={14} aria-hidden="true" />
  }
  return <Minus size={14} aria-hidden="true" />
}

function formatPresetPrice(basePrice, ratio, currencyCode) {
  const rawPrice = basePrice * ratio
  if (currencyCode === 'YER' || basePrice >= 100) {
    return String(Math.round(rawPrice))
  }
  return String(Math.round(rawPrice * 100) / 100)
}

export function PricingSimulator({
  products,
  demonstrationScenario,
  selectedProduct,
  proposedPriceInput,
  storeCurrency = 'USD',
  onSelectProduct,
  onChangeProposedPrice,
  catalogGroupLabel,
  sectionId = 'scenarios',
}) {
  const { t, productText } = useLanguage()
  const [runState, setRunState] = useState(INITIAL_SIMULATION_RUN_STATE)

  if (!selectedProduct) {
    return null
  }

  const selectedProductName = productText(selectedProduct, 'name')
  const activeCurrency = selectedProduct.currency || storeCurrency
  const currencyDigits = activeCurrency === 'YER' ? 0 : 2
  const priceStep = activeCurrency === 'YER' ? '10' : '0.5'
  const suppliedElasticity = selectedProduct.priceElasticity
  const hasInvalidElasticity =
    suppliedElasticity !== undefined &&
    !isSupportedPriceElasticity(suppliedElasticity)

  const baselineMetrics = calculateScenarioMetrics({
    price: selectedProduct.price,
    unitCost: selectedProduct.unitCost,
    quantity: selectedProduct.monthlySales,
  })

  const simulation = getVisibleSimulationResult(runState, selectedProduct.id)
  const visibleErrorCode = getVisibleSimulationError(
    runState,
    selectedProduct.id,
    proposedPriceInput,
  )
  const isStale = isSimulationResultStale(
    runState,
    selectedProduct,
    proposedPriceInput,
  )

  const allSelectableItems = demonstrationScenario
    ? [...products, demonstrationScenario]
    : products

  function handleSelectChange(event) {
    const nextId = event.target.value
    const nextItem = allSelectableItems.find((item) => item.id === nextId)
    if (nextItem) {
      setRunState((previous) => clearSimulationError(previous))
      onSelectProduct(nextItem)
    }
  }

  function handleSubmitSimulation(event) {
    event.preventDefault()
    // The only execution path: run against the current input and store the
    // result. Editing the input never reaches this function.
    setRunState((previous) =>
      runSimulation(previous, {
        product: selectedProduct,
        proposedPriceInput,
      }),
    )
  }

  function handleChangeProposedPrice(value) {
    // Error visibility is derived from the input value (see
    // getVisibleSimulationError), so editing never needs to clear state or run
    // a simulation. This also covers resets from outside the simulator.
    onChangeProposedPrice(value)
  }

  function applyPreset(ratio) {
    handleChangeProposedPrice(
      formatPresetPrice(selectedProduct.price, ratio, activeCurrency),
    )
  }

  const errorMessage = visibleErrorCode
    ? t(ERROR_KEYS[visibleErrorCode] ?? 'simulator.errors.calculation')
    : null
  const directionLabel = (direction) => t(`simulator.directions.${direction}`)
  const staleMessage =
    simulation && isStale && !visibleErrorCode ? t('simulator.stale') : ''
  const simulationNoticeMessage =
    simulation && !isStale && !visibleErrorCode
      ? t('simulator.notice', {
          product: selectedProductName,
          current: formatCurrency(simulation.current.price, {
            currency: activeCurrency,
            maximumFractionDigits: currencyDigits,
          }),
          proposed: formatCurrency(simulation.proposed.price, {
            currency: activeCurrency,
            maximumFractionDigits: currencyDigits,
          }),
          quantity: formatQuantity(simulation.proposed.quantity),
        })
      : ''

  function getOptionLabel(item, priceLabel) {
    return t('simulator.optionLabel', {
      name: productText(item, 'name'),
      price: priceLabel,
      sales: formatQuantity(item.monthlySales),
    })
  }

  return (
    <section
      className="simulator-section"
      id={sectionId}
      aria-labelledby="simulator-heading"
    >
      <div className="section-heading simulator-section__heading">
        <div>
          <div className="eyebrow">{t('simulator.eyebrow')}</div>
          <h2 id="simulator-heading">
            {t('simulator.title')}{' '}
            <span className="section-count">
              <bdi dir="ltr">
                {t('simulator.elasticityBadge', {
                  elasticity: selectedProduct.priceElasticity ?? DEFAULT_PRICE_ELASTICITY,
                })}
              </bdi>
            </span>
          </h2>
          <p>
            {t('simulator.description')}
          </p>
        </div>
        {demonstrationScenario && (
          <div className="simulator-benchmark-switch">
            <button
              className={`button button--ghost${selectedProduct.id === demonstrationScenario.id ? ' button--ghost-active' : ''}`}
              type="button"
              onClick={() => {
                setRunState((previous) => clearSimulationError(previous))
                onSelectProduct(demonstrationScenario)
              }}
            >
              {t('simulator.benchmarkCta', {
                from: formatQuantity(demonstrationScenario.price),
                to: formatQuantity(demonstrationScenario.suggestedPrice),
                currency: demonstrationScenario.currency,
              })}
            </button>
          </div>
        )}
      </div>

      <div className="simulator-workbench">
        {/* Left Column: Product Selection, Baseline & Proposed Price Input */}
        <form
          className="simulator-controls"
          onSubmit={handleSubmitSimulation}
          noValidate
        >
          <div className="simulator-controls__top">
            <span className="simulator-controls__icon" aria-hidden="true">
              <SlidersHorizontal size={18} />
            </span>
            <div>
              <span className="eyebrow">{t('simulator.stepEyebrow')}</span>
              <h3>{t('simulator.stepTitle')}</h3>
            </div>
          </div>

          <div className="sim-field">
            <label htmlFor="simulator-product-select">{t('simulator.productLabel')}</label>
            <select
              id="simulator-product-select"
              className="sim-select"
              value={selectedProduct.id}
              onChange={handleSelectChange}
            >
              <optgroup label={catalogGroupLabel ?? t('simulator.catalogGroup')}>
                {products.map((item) => (
                  <option key={item.id} value={item.id}>
                    {getOptionLabel(
                      item,
                      formatCurrency(item.price, { currency: item.currency || storeCurrency }),
                    )}
                  </option>
                ))}
              </optgroup>
              {demonstrationScenario && (
                <optgroup label={t('simulator.benchmarkGroup')}>
                  <option value={demonstrationScenario.id}>
                    {getOptionLabel(
                      demonstrationScenario,
                      `${formatQuantity(demonstrationScenario.price)} ${demonstrationScenario.currency}`,
                    )}
                  </option>
                </optgroup>
              )}
            </select>
          </div>

          <div
            className="sim-baseline-card"
            aria-label={t('simulator.baselineAria', { product: selectedProductName })}
          >
            <div className="sim-baseline-card__header">
              <span className="product-avatar">
                {selectedProduct.monogram}
              </span>
              <div>
                <strong>{selectedProductName}</strong>
                <small>
                  {productText(selectedProduct, 'category')} · {selectedProduct.sku}
                </small>
              </div>
            </div>

            <dl className="sim-baseline-grid">
              <div>
                <dt>{t('simulator.currentPrice')}</dt>
                <dd>
                  {formatCurrency(selectedProduct.price, {
                    currency: activeCurrency,
                    maximumFractionDigits: currencyDigits,
                  })}
                </dd>
              </div>
              <div>
                <dt>{t('simulator.unitCost')}</dt>
                <dd>
                  {formatCurrency(selectedProduct.unitCost, {
                    currency: activeCurrency,
                    maximumFractionDigits: currencyDigits,
                  })}
                </dd>
              </div>
              <div>
                <dt>{t('simulator.avgSales')}</dt>
                <dd>{formatQuantity(selectedProduct.monthlySales)} {t('common.units')}</dd>
              </div>
              <div>
                <dt>{t('simulator.elasticity')}</dt>
                <dd>
                  <bdi dir="ltr">
                    {selectedProduct.priceElasticity ?? DEFAULT_PRICE_ELASTICITY}
                  </bdi>
                </dd>
              </div>
            </dl>
          </div>

          {hasInvalidElasticity && visibleErrorCode !== 'invalid_elasticity' && (
            <div className="sim-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{t('simulator.errors.invalidElasticity')}</span>
            </div>
          )}

          <div className="sim-field">
            <div className="sim-field__label-row">
              <label htmlFor="proposed-price-input">
                {t('simulator.proposedLabel', { currency: activeCurrency })}
              </label>
              <span className="sim-field__hint">{t('simulator.liveHint')}</span>
            </div>
            <div className="sim-price-input-row">
              <input
                id="proposed-price-input"
                className={`sim-input${visibleErrorCode ? ' sim-input--invalid' : ''}`}
                type="number"
                inputMode="decimal"
                min="0.01"
                step={priceStep}
                value={proposedPriceInput}
                onChange={(event) => {
                  handleChangeProposedPrice(event.target.value)
                }}
                aria-invalid={Boolean(visibleErrorCode)}
                aria-describedby={
                  visibleErrorCode ? 'proposed-price-error' : undefined
                }
                placeholder={String(selectedProduct.price)}
              />
              <button className="button button--primary sim-run-btn" type="submit">
                <Play size={14} />
                <span>{t('simulator.run')}</span>
              </button>
            </div>

            <div className="sim-presets" role="group" aria-label={t('simulator.presetsAria')}>
              {PRICE_PRESET_MULTIPLIERS.map((preset) => (
                <button
                  key={preset.id}
                  className="sim-preset-btn"
                  type="button"
                  onClick={() => applyPreset(preset.ratio)}
                >
                  {preset.id === 'current' ? (
                    t(`simulator.presets.${preset.id}`)
                  ) : (
                    <bdi dir="ltr">{t(`simulator.presets.${preset.id}`)}</bdi>
                  )}
                </button>
              ))}
            </div>

            <div className="sim-secondary-actions">
              <button
                className="sim-link-btn"
                type="button"
                onClick={() => {
                  handleChangeProposedPrice(String(selectedProduct.price))
                }}
              >
                <RotateCcw size={13} />
                <span>
                  {t('simulator.reset', {
                    price: formatCurrency(selectedProduct.price, {
                      currency: activeCurrency,
                      maximumFractionDigits: currencyDigits,
                    }),
                  })}
                </span>
              </button>
            </div>
          </div>

          {visibleErrorCode && (
            <div
              className="sim-error"
              id="proposed-price-error"
              role="alert"
            >
              <AlertCircle size={16} aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {(staleMessage || simulationNoticeMessage) && (
            <div className="sim-live-notice" role="status">
              <span>{staleMessage || simulationNoticeMessage}</span>
            </div>
          )}
        </form>

        {/* Right Column: Dynamic Comparison Results */}
        <div className="simulator-results" aria-live="polite">
          {simulation ? (
            <>
              {simulation.proposed.unitCost > simulation.proposed.price && (
                <div className="sim-loss-warning" role="status">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>{t('simulator.lossWarning')}</span>
                </div>
              )}

              <div className="sim-kpi-grid" aria-label={t('simulator.kpi.demandAria')}>
                <article className="sim-kpi-card">
                  <div className="sim-kpi-card__top">
                    <span className="sim-kpi-card__label">{t('simulator.kpi.demand')}</span>
                    <span
                      className={`sim-pill sim-pill--${simulation.changes.quantity.direction}`}
                    >
                      <DirectionIcon direction={simulation.changes.quantity.direction} />
                      <span>{directionLabel(simulation.changes.quantity.direction)}</span>
                    </span>
                  </div>
                  <strong
                    className="sim-kpi-card__value"
                    title={formatQuantity(simulation.proposed.quantity, {
                      notation: 'standard',
                      maximumFractionDigits: 4,
                    })}
                  >
                    <bdi dir="ltr">{formatQuantity(simulation.proposed.quantity)}</bdi>{' '}
                    <small>{t('common.units')}</small>
                  </strong>
                  <div className="sim-kpi-card__delta">
                    <span>
                      <DemandDifference
                        difference={simulation.changes.quantity.difference}
                        percentage={simulation.changes.quantity.percentChange}
                      />
                    </span>
                    <small>
                      {t('simulator.kpi.from')}{' '}
                      <bdi dir="ltr">{formatQuantity(simulation.current.quantity)}</bdi>{' '}
                      {t('common.units')}
                    </small>
                  </div>
                </article>

                <article className="sim-kpi-card">
                  <div className="sim-kpi-card__top">
                    <span className="sim-kpi-card__label">{t('simulator.kpi.revenue')}</span>
                    <span
                      className={`sim-pill sim-pill--${simulation.changes.revenue.direction}`}
                    >
                      <DirectionIcon direction={simulation.changes.revenue.direction} />
                      <span>{directionLabel(simulation.changes.revenue.direction)}</span>
                    </span>
                  </div>
                  <strong
                    className="sim-kpi-card__value"
                    title={formatCurrency(simulation.proposed.revenue, {
                      currency: activeCurrency,
                      maximumFractionDigits: currencyDigits,
                      notation: 'standard',
                    })}
                  >
                    <bdi dir="ltr">
                      {formatCurrency(simulation.proposed.revenue, {
                        currency: activeCurrency,
                        maximumFractionDigits: currencyDigits,
                      })}
                    </bdi>
                  </strong>
                  <div className="sim-kpi-card__delta">
                    <span>
                      <bdi dir="ltr">
                        {formatSignedCurrency(simulation.changes.revenue.difference, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}{' '}
                        (
                        {formatPercentage(simulation.changes.revenue.percentChange, {
                          showSign: true,
                        })}
                        )
                      </bdi>
                    </span>
                    <small>
                      {t('simulator.kpi.from')}{' '}
                      <bdi dir="ltr">
                        {formatCurrency(simulation.current.revenue, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}
                      </bdi>
                    </small>
                  </div>
                </article>

                <article
                  className={`sim-kpi-card sim-kpi-card--highlight${
                    simulation.proposed.grossProfit < 0
                      ? ' sim-kpi-card--loss'
                      : ''
                  }`}
                >
                  <div className="sim-kpi-card__top">
                    <span className="sim-kpi-card__label">{t('simulator.kpi.profit')}</span>
                    <span
                      className={`sim-pill sim-pill--${simulation.changes.grossProfit.direction}`}
                    >
                      <DirectionIcon direction={simulation.changes.grossProfit.direction} />
                      <span>{directionLabel(simulation.changes.grossProfit.direction)}</span>
                    </span>
                  </div>
                  <strong
                    className="sim-kpi-card__value"
                    title={formatCurrency(simulation.proposed.grossProfit, {
                      currency: activeCurrency,
                      maximumFractionDigits: currencyDigits,
                      notation: 'standard',
                    })}
                  >
                    <bdi dir="ltr">
                      {formatCurrency(simulation.proposed.grossProfit, {
                        currency: activeCurrency,
                        maximumFractionDigits: currencyDigits,
                      })}
                    </bdi>
                  </strong>
                  <div className="sim-kpi-card__delta">
                    <span>
                      <bdi dir="ltr">
                        {formatSignedCurrency(simulation.changes.grossProfit.difference, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}{' '}
                        (
                        {formatPercentage(simulation.changes.grossProfit.percentChange, {
                          showSign: true,
                        })}
                        )
                      </bdi>
                    </span>
                    <small>
                      {t('simulator.kpi.from')}{' '}
                      <bdi dir="ltr">
                        {formatCurrency(simulation.current.grossProfit, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}
                      </bdi>
                    </small>
                  </div>
                </article>

                <article className="sim-kpi-card">
                  <div className="sim-kpi-card__top">
                    <span className="sim-kpi-card__label">{t('simulator.kpi.margin')}</span>
                    <span
                      className={`sim-pill sim-pill--${simulation.changes.profitMargin.direction}`}
                    >
                      <DirectionIcon
                        direction={simulation.changes.profitMargin.direction}
                      />
                      <span>{directionLabel(simulation.changes.profitMargin.direction)}</span>
                    </span>
                  </div>
                  <strong
                    className="sim-kpi-card__value"
                    title={formatPercentage(simulation.proposed.profitMargin, {
                      notation: 'standard',
                      maximumFractionDigits: 4,
                    })}
                  >
                    <bdi dir="ltr">
                      {formatPercentage(simulation.proposed.profitMargin)}
                    </bdi>
                  </strong>
                  <div className="sim-kpi-card__delta">
                    <span>
                      <bdi dir="ltr">
                        {formatPercentage(simulation.changes.profitMargin.difference, {
                          showSign: true,
                        }).replace('%', '')}
                      </bdi>{' '}
                      {t('common.percentagePoints')}
                    </span>
                    <small>
                      {t('simulator.kpi.from')}{' '}
                      <bdi dir="ltr">
                        {formatPercentage(simulation.current.profitMargin)}
                      </bdi>
                    </small>
                  </div>
                </article>
              </div>

              <div className="sim-comparison-table-wrap">
                <table
                  className="sim-comparison-table"
                  aria-label={t('simulator.table.aria')}
                >
                  <thead>
                    <tr>
                      <th scope="col">{t('simulator.table.metric')}</th>
                      <th scope="col">{t('simulator.table.currentScenario')}</th>
                      <th scope="col">{t('simulator.table.proposedScenario')}</th>
                      <th scope="col">{t('simulator.table.difference')}</th>
                      <th scope="col">{t('simulator.table.direction')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td data-label={t('simulator.table.fields.metric')}>
                        <strong>{t('simulator.table.rows.price')}</strong>
                      </td>
                      <td data-label={t('simulator.table.fields.current')} className="table-number">
                        <bdi dir="ltr">
                          {formatCurrency(simulation.current.price, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.proposed')} className="table-number">
                        <bdi dir="ltr">
                          {formatCurrency(simulation.proposed.price, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.difference')} className="table-number">
                        <bdi dir="ltr">
                          {formatSignedCurrency(simulation.changes.price.difference, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}{' '}
                          ({formatPercentage(simulation.changes.price.percentChange, { showSign: true })})
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.direction')}>
                        <span className={`sim-pill sim-pill--${simulation.changes.price.direction}`}>
                          <DirectionIcon direction={simulation.changes.price.direction} />
                          <span>{directionLabel(simulation.changes.price.direction)}</span>
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td data-label={t('simulator.table.fields.metric')}>
                        <strong>{t('simulator.table.rows.demand')}</strong>
                      </td>
                      <td data-label={t('simulator.table.fields.current')} className="table-number">
                        <bdi dir="ltr">{formatQuantity(simulation.current.quantity)}</bdi>{' '}
                        {t('common.units')}
                      </td>
                      <td data-label={t('simulator.table.fields.proposed')} className="table-number">
                        <bdi dir="ltr">{formatQuantity(simulation.proposed.quantity)}</bdi>{' '}
                        {t('common.units')}
                      </td>
                      <td data-label={t('simulator.table.fields.difference')} className="table-number">
                        <DemandDifference
                          difference={simulation.changes.quantity.difference}
                          percentage={simulation.changes.quantity.percentChange}
                        />
                      </td>
                      <td data-label={t('simulator.table.fields.direction')}>
                        <span
                          className={`sim-pill sim-pill--${simulation.changes.quantity.direction}`}
                        >
                          <DirectionIcon direction={simulation.changes.quantity.direction} />
                          <span>{directionLabel(simulation.changes.quantity.direction)}</span>
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td data-label={t('simulator.table.fields.metric')}>
                        <strong>{t('simulator.table.rows.revenue')}</strong>
                      </td>
                      <td data-label={t('simulator.table.fields.current')} className="table-number">
                        <bdi dir="ltr">
                          {formatCurrency(simulation.current.revenue, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.proposed')} className="table-number">
                        <bdi dir="ltr">
                          {formatCurrency(simulation.proposed.revenue, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.difference')} className="table-number">
                        <bdi dir="ltr">
                          {formatSignedCurrency(simulation.changes.revenue.difference, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}{' '}
                          ({formatPercentage(simulation.changes.revenue.percentChange, { showSign: true })})
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.direction')}>
                        <span
                          className={`sim-pill sim-pill--${simulation.changes.revenue.direction}`}
                        >
                          <DirectionIcon direction={simulation.changes.revenue.direction} />
                          <span>{directionLabel(simulation.changes.revenue.direction)}</span>
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td data-label={t('simulator.table.fields.metric')}>
                        <strong>{t('simulator.table.rows.totalCost')}</strong>
                      </td>
                      <td data-label={t('simulator.table.fields.current')} className="table-number">
                        <bdi dir="ltr">
                          {formatCurrency(simulation.current.totalCost, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.proposed')} className="table-number">
                        <bdi dir="ltr">
                          {formatCurrency(simulation.proposed.totalCost, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.difference')} className="table-number">
                        <bdi dir="ltr">
                          {formatSignedCurrency(simulation.changes.totalCost.difference, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}{' '}
                          ({formatPercentage(simulation.changes.totalCost.percentChange, { showSign: true })})
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.direction')}>
                        <span
                          className={`sim-pill sim-pill--${simulation.changes.totalCost.direction}`}
                        >
                          <DirectionIcon direction={simulation.changes.totalCost.direction} />
                          <span>{directionLabel(simulation.changes.totalCost.direction)}</span>
                        </span>
                      </td>
                    </tr>

                    <tr className="sim-comparison-table__profit-row">
                      <td data-label={t('simulator.table.fields.metric')}>
                        <strong>{t('simulator.table.rows.profit')}</strong>
                      </td>
                      <td data-label={t('simulator.table.fields.current')} className="table-number">
                        <bdi dir="ltr">
                          {formatCurrency(simulation.current.grossProfit, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.proposed')} className="table-number">
                        <bdi dir="ltr">
                          {formatCurrency(simulation.proposed.grossProfit, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.difference')} className="table-number">
                        <bdi dir="ltr">
                          {formatSignedCurrency(simulation.changes.grossProfit.difference, {
                            currency: activeCurrency,
                            maximumFractionDigits: currencyDigits,
                          })}{' '}
                          ({formatPercentage(simulation.changes.grossProfit.percentChange, { showSign: true })})
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.direction')}>
                        <span
                          className={`sim-pill sim-pill--${simulation.changes.grossProfit.direction}`}
                        >
                          <DirectionIcon
                            direction={simulation.changes.grossProfit.direction}
                          />
                          <span>{directionLabel(simulation.changes.grossProfit.direction)}</span>
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td data-label={t('simulator.table.fields.metric')}>
                        <strong>{t('simulator.table.rows.margin')}</strong>
                      </td>
                      <td data-label={t('simulator.table.fields.current')} className="table-number">
                        <bdi dir="ltr">
                          {formatPercentage(simulation.current.profitMargin)}
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.proposed')} className="table-number">
                        <bdi dir="ltr">
                          {formatPercentage(simulation.proposed.profitMargin)}
                        </bdi>
                      </td>
                      <td data-label={t('simulator.table.fields.difference')} className="table-number">
                        <bdi dir="ltr">
                          {formatPercentage(simulation.changes.profitMargin.difference, {
                            showSign: true,
                          }).replace('%', '')}
                        </bdi>{' '}
                        {t('common.percentagePoints')}
                      </td>
                      <td data-label={t('simulator.table.fields.direction')}>
                        <span
                          className={`sim-pill sim-pill--${simulation.changes.profitMargin.direction}`}
                        >
                          <DirectionIcon
                            direction={simulation.changes.profitMargin.direction}
                          />
                          <span>{directionLabel(simulation.changes.profitMargin.direction)}</span>
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <ScenarioComparisonChart
                current={simulation.current}
                proposed={simulation.proposed}
                changes={simulation.changes}
                currencyCode={activeCurrency}
                maximumFractionDigits={currencyDigits}
              />
            </>
          ) : (
            <div className="sim-empty-results">
              <h3>{t('simulator.empty.title')}</h3>
              <p>
                {t('simulator.empty.body', {
                  product: selectedProductName,
                  quantity: formatQuantity(baselineMetrics.quantity),
                  revenue: formatCurrency(baselineMetrics.revenue, {
                    currency: activeCurrency,
                    maximumFractionDigits: currencyDigits,
                  }),
                  profit: formatCurrency(baselineMetrics.grossProfit, {
                    currency: activeCurrency,
                    maximumFractionDigits: currencyDigits,
                  }),
                  margin: formatPercentage(baselineMetrics.profitMargin),
                })}
              </p>
            </div>
          )}

          <SimulationAssumptions
            productName={selectedProductName}
            current={simulation?.current ?? baselineMetrics}
            proposed={simulation?.proposed ?? null}
            assumptions={
              simulation?.assumptions ?? {
                priceElasticity:
                  selectedProduct.priceElasticity ?? DEFAULT_PRICE_ELASTICITY,
              }
            }
            currencyCode={activeCurrency}
            maximumFractionDigits={currencyDigits}
          />
        </div>
      </div>
    </section>
  )
}
