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
import { DEFAULT_PRICE_ELASTICITY } from '../../../data/products.js'
import { formatCurrency } from '../../../utils/formatCurrency.js'
import {
  formatPercentage,
  formatQuantity,
  formatSignedCurrency,
  formatSignedQuantity,
} from '../../../utils/formatSimulationMetrics.js'
import {
  calculateScenarioMetrics,
  evaluatePriceSimulation,
} from '../domain/simulatePriceChange.js'
import { ScenarioComparisonChart } from './ScenarioComparisonChart.jsx'
import { SimulationAssumptions } from './SimulationAssumptions.jsx'

const PRICE_PRESET_MULTIPLIERS = [
  { label: '−15%', ratio: 0.85 },
  { label: '−10%', ratio: 0.9 },
  { label: '−5%', ratio: 0.95 },
  { label: 'Current (0%)', ratio: 1 },
  { label: '+10%', ratio: 1.1 },
  { label: '+15%', ratio: 1.15 },
  { label: '+20%', ratio: 1.2 },
]

function DirectionIcon({ direction }) {
  if (direction === 'increase') {
    return <ArrowUpRight size={14} aria-hidden="true" />
  }
  if (direction === 'decrease') {
    return <ArrowDownRight size={14} aria-hidden="true" />
  }
  return <Minus size={14} aria-hidden="true" />
}

function getDirectionLabel(direction) {
  if (direction === 'increase') return 'Increased'
  if (direction === 'decrease') return 'Decreased'
  return 'Unchanged'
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
}) {
  const [simulationNotice, setSimulationNotice] = useState('')
  const [noticeProductId, setNoticeProductId] = useState(selectedProduct.id)

  // A status message belongs to the product that produced it. Selecting another
  // product (from the catalog table or detail modal) must not leave the previous
  // product's message on screen.
  if (noticeProductId !== selectedProduct.id) {
    setNoticeProductId(selectedProduct.id)
    setSimulationNotice('')
  }

  const activeCurrency = selectedProduct.currency || storeCurrency
  const currencyDigits = activeCurrency === 'YER' ? 0 : 2
  const priceStep = activeCurrency === 'YER' ? '10' : '0.5'

  const baselineMetrics = calculateScenarioMetrics({
    price: selectedProduct.price,
    unitCost: selectedProduct.unitCost,
    quantity: selectedProduct.monthlySales,
  })

  const evaluation = evaluatePriceSimulation({
    product: selectedProduct,
    proposedPriceInput,
  })

  const allSelectableItems = demonstrationScenario
    ? [...products, demonstrationScenario]
    : products

  function handleSelectChange(event) {
    const nextId = event.target.value
    const nextItem = allSelectableItems.find((item) => item.id === nextId)
    if (nextItem) {
      setSimulationNotice('')
      onSelectProduct(nextItem)
    }
  }

  function handleSubmitSimulation(event) {
    event.preventDefault()
    if (!evaluation.isValid) {
      setSimulationNotice('')
      return
    }

    const { current, proposed } = evaluation.simulation
    setSimulationNotice(
      `Simulation updated for ${selectedProduct.name}: ${formatCurrency(current.price, {
        currency: activeCurrency,
        maximumFractionDigits: currencyDigits,
      })} → ${formatCurrency(proposed.price, {
        currency: activeCurrency,
        maximumFractionDigits: currencyDigits,
      })} (${formatQuantity(proposed.quantity)} est. monthly units).`,
    )
  }

  function applyPreset(ratio) {
    setSimulationNotice('')
    onChangeProposedPrice(
      formatPresetPrice(selectedProduct.price, ratio, activeCurrency),
    )
  }

  const simulation = evaluation.simulation

  return (
    <section
      className="simulator-section"
      id="scenarios"
      aria-labelledby="simulator-heading"
    >
      <div className="section-heading simulator-section__heading">
        <div>
          <div className="eyebrow">PRICE ELASTICITY WORKBENCH</div>
          <h2 id="simulator-heading">
            Pricing Scenario Simulator{' '}
            <span className="section-count">E = {selectedProduct.priceElasticity ?? DEFAULT_PRICE_ELASTICITY}</span>
          </h2>
          <p>
            Select a product, enter a proposed selling price, and compare estimated
            demand, revenue, cost, and gross profit against your current baseline.
          </p>
        </div>
        {demonstrationScenario && (
          <div className="simulator-benchmark-switch">
            <button
              className={`button button--ghost${selectedProduct.id === demonstrationScenario.id ? ' button--ghost-active' : ''}`}
              type="button"
              onClick={() => {
                setSimulationNotice('')
                onSelectProduct(demonstrationScenario)
              }}
            >
              Load Coffee Benchmark (1,000 → 1,200 YER)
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
              <span className="eyebrow">STEP 1 · SELECT & CONFIGURE</span>
              <h3>Scenario parameters</h3>
            </div>
          </div>

          <div className="sim-field">
            <label htmlFor="simulator-product-select">Product to simulate</label>
            <select
              id="simulator-product-select"
              className="sim-select"
              value={selectedProduct.id}
              onChange={handleSelectChange}
            >
              <optgroup label="Store Catalog (USD)">
                {products.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {formatCurrency(item.price, { currency: item.currency || storeCurrency })} ({item.monthlySales} units/mo)
                  </option>
                ))}
              </optgroup>
              {demonstrationScenario && (
                <optgroup label="Reference Benchmark (YER)">
                  <option value={demonstrationScenario.id}>
                    {demonstrationScenario.name} — 1,000 YER (50 units/mo)
                  </option>
                </optgroup>
              )}
            </select>
          </div>

          <div
            className="sim-baseline-card"
            aria-label={`Current baseline for ${selectedProduct.name}`}
          >
            <div className="sim-baseline-card__header">
              <span className="product-avatar">
                {selectedProduct.monogram}
              </span>
              <div>
                <strong>{selectedProduct.name}</strong>
                <small>
                  {selectedProduct.category} · {selectedProduct.sku}
                </small>
              </div>
            </div>

            <dl className="sim-baseline-grid">
              <div>
                <dt>Current price (P0)</dt>
                <dd>
                  {formatCurrency(selectedProduct.price, {
                    currency: activeCurrency,
                    maximumFractionDigits: currencyDigits,
                  })}
                </dd>
              </div>
              <div>
                <dt>Unit cost</dt>
                <dd>
                  {formatCurrency(selectedProduct.unitCost, {
                    currency: activeCurrency,
                    maximumFractionDigits: currencyDigits,
                  })}
                </dd>
              </div>
              <div>
                <dt>Avg. monthly sales (Q0)</dt>
                <dd>{formatQuantity(selectedProduct.monthlySales)} units</dd>
              </div>
              <div>
                <dt>Assumed elasticity (E)</dt>
                <dd>{selectedProduct.priceElasticity ?? DEFAULT_PRICE_ELASTICITY}</dd>
              </div>
            </dl>
          </div>

          <div className="sim-field">
            <div className="sim-field__label-row">
              <label htmlFor="proposed-price-input">
                Proposed selling price (P1 in {activeCurrency})
              </label>
              <span className="sim-field__hint">Updates live</span>
            </div>
            <div className="sim-price-input-row">
              <input
                id="proposed-price-input"
                className={`sim-input${!evaluation.isValid ? ' sim-input--invalid' : ''}`}
                type="number"
                inputMode="decimal"
                min="0.01"
                step={priceStep}
                value={proposedPriceInput}
                onChange={(event) => {
                  setSimulationNotice('')
                  onChangeProposedPrice(event.target.value)
                }}
                aria-invalid={!evaluation.isValid}
                aria-describedby={!evaluation.isValid ? 'proposed-price-error' : undefined}
                placeholder={String(selectedProduct.price)}
              />
              <button className="button button--primary sim-run-btn" type="submit">
                <Play size={14} />
                <span>Run simulation</span>
              </button>
            </div>

            <div className="sim-presets" role="group" aria-label="Quick price adjustments">
              {PRICE_PRESET_MULTIPLIERS.map((preset) => (
                <button
                  key={preset.label}
                  className="sim-preset-btn"
                  type="button"
                  onClick={() => applyPreset(preset.ratio)}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="sim-secondary-actions">
              <button
                className="sim-link-btn"
                type="button"
                onClick={() => {
                  setSimulationNotice('')
                  onChangeProposedPrice(String(selectedProduct.price))
                }}
              >
                <RotateCcw size={13} />
                <span>Reset to current price ({formatCurrency(selectedProduct.price, { currency: activeCurrency, maximumFractionDigits: currencyDigits })})</span>
              </button>
            </div>
          </div>

          {!evaluation.isValid && (
            <div
              className="sim-error"
              id="proposed-price-error"
              role="alert"
            >
              <AlertCircle size={16} aria-hidden="true" />
              <span>{evaluation.error}</span>
            </div>
          )}

          {simulationNotice && evaluation.isValid && (
            <div className="sim-live-notice" role="status">
              <span>{simulationNotice}</span>
            </div>
          )}
        </form>

        {/* Right Column: Dynamic Comparison Results */}
        <div className="simulator-results" aria-live="polite">
          {simulation ? (
            <>
              <div className="sim-kpi-grid" aria-label="Key scenario differences">
                <article className="sim-kpi-card">
                  <div className="sim-kpi-card__top">
                    <span className="sim-kpi-card__label">Estimated demand (Q1)</span>
                    <span
                      className={`sim-pill sim-pill--${simulation.changes.quantity.direction}`}
                    >
                      <DirectionIcon direction={simulation.changes.quantity.direction} />
                      <span>{getDirectionLabel(simulation.changes.quantity.direction)}</span>
                    </span>
                  </div>
                  <strong className="sim-kpi-card__value">
                    {formatQuantity(simulation.proposed.quantity)} <small>units</small>
                  </strong>
                  <div className="sim-kpi-card__delta">
                    <span>
                      {formatSignedQuantity(simulation.changes.quantity.difference)} units (
                      {formatPercentage(simulation.changes.quantity.percentChange, {
                        showSign: true,
                      })}
                      )
                    </span>
                    <small>from {formatQuantity(simulation.current.quantity)} units</small>
                  </div>
                </article>

                <article className="sim-kpi-card">
                  <div className="sim-kpi-card__top">
                    <span className="sim-kpi-card__label">Monthly revenue</span>
                    <span
                      className={`sim-pill sim-pill--${simulation.changes.revenue.direction}`}
                    >
                      <DirectionIcon direction={simulation.changes.revenue.direction} />
                      <span>{getDirectionLabel(simulation.changes.revenue.direction)}</span>
                    </span>
                  </div>
                  <strong className="sim-kpi-card__value">
                    {formatCurrency(simulation.proposed.revenue, {
                      currency: activeCurrency,
                      maximumFractionDigits: currencyDigits,
                    })}
                  </strong>
                  <div className="sim-kpi-card__delta">
                    <span>
                      {formatSignedCurrency(simulation.changes.revenue.difference, {
                        currency: activeCurrency,
                        maximumFractionDigits: currencyDigits,
                      })}{' '}
                      (
                      {formatPercentage(simulation.changes.revenue.percentChange, {
                        showSign: true,
                      })}
                      )
                    </span>
                    <small>
                      from{' '}
                      {formatCurrency(simulation.current.revenue, {
                        currency: activeCurrency,
                        maximumFractionDigits: currencyDigits,
                      })}
                    </small>
                  </div>
                </article>

                <article className="sim-kpi-card sim-kpi-card--highlight">
                  <div className="sim-kpi-card__top">
                    <span className="sim-kpi-card__label">Gross profit</span>
                    <span
                      className={`sim-pill sim-pill--${simulation.changes.grossProfit.direction}`}
                    >
                      <DirectionIcon direction={simulation.changes.grossProfit.direction} />
                      <span>{getDirectionLabel(simulation.changes.grossProfit.direction)}</span>
                    </span>
                  </div>
                  <strong className="sim-kpi-card__value">
                    {formatCurrency(simulation.proposed.grossProfit, {
                      currency: activeCurrency,
                      maximumFractionDigits: currencyDigits,
                    })}
                  </strong>
                  <div className="sim-kpi-card__delta">
                    <span>
                      {formatSignedCurrency(simulation.changes.grossProfit.difference, {
                        currency: activeCurrency,
                        maximumFractionDigits: currencyDigits,
                      })}{' '}
                      (
                      {formatPercentage(simulation.changes.grossProfit.percentChange, {
                        showSign: true,
                      })}
                      )
                    </span>
                    <small>
                      from{' '}
                      {formatCurrency(simulation.current.grossProfit, {
                        currency: activeCurrency,
                        maximumFractionDigits: currencyDigits,
                      })}
                    </small>
                  </div>
                </article>

                <article className="sim-kpi-card">
                  <div className="sim-kpi-card__top">
                    <span className="sim-kpi-card__label">Profit margin</span>
                    <span
                      className={`sim-pill sim-pill--${simulation.changes.profitMargin.direction}`}
                    >
                      <DirectionIcon
                        direction={simulation.changes.profitMargin.direction}
                      />
                      <span>{getDirectionLabel(simulation.changes.profitMargin.direction)}</span>
                    </span>
                  </div>
                  <strong className="sim-kpi-card__value">
                    {formatPercentage(simulation.proposed.profitMargin)}
                  </strong>
                  <div className="sim-kpi-card__delta">
                    <span>
                      {formatPercentage(simulation.changes.profitMargin.difference, {
                        showSign: true,
                      }).replace('%', ' pp')}
                    </span>
                    <small>
                      from {formatPercentage(simulation.current.profitMargin)}
                    </small>
                  </div>
                </article>
              </div>

              <div className="sim-comparison-table-wrap">
                <table
                  className="sim-comparison-table"
                  aria-label="Current scenario versus proposed scenario comparison"
                >
                  <thead>
                    <tr>
                      <th scope="col">METRIC</th>
                      <th scope="col">CURRENT SCENARIO</th>
                      <th scope="col">PROPOSED SCENARIO</th>
                      <th scope="col">DIFFERENCE</th>
                      <th scope="col">DIRECTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td data-label="Metric">
                        <strong>Selling price</strong>
                      </td>
                      <td data-label="Current scenario" className="table-number">
                        {formatCurrency(simulation.current.price, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}
                      </td>
                      <td data-label="Proposed scenario" className="table-number">
                        {formatCurrency(simulation.proposed.price, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}
                      </td>
                      <td data-label="Difference" className="table-number">
                        {formatSignedCurrency(simulation.changes.price.difference, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}{' '}
                        ({formatPercentage(simulation.changes.price.percentChange, { showSign: true })})
                      </td>
                      <td data-label="Direction">
                        <span className={`sim-pill sim-pill--${simulation.changes.price.direction}`}>
                          <DirectionIcon direction={simulation.changes.price.direction} />
                          <span>{getDirectionLabel(simulation.changes.price.direction)}</span>
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td data-label="Metric">
                        <strong>Estimated monthly demand</strong>
                      </td>
                      <td data-label="Current scenario" className="table-number">
                        {formatQuantity(simulation.current.quantity)} units
                      </td>
                      <td data-label="Proposed scenario" className="table-number">
                        {formatQuantity(simulation.proposed.quantity)} units
                      </td>
                      <td data-label="Difference" className="table-number">
                        {formatSignedQuantity(simulation.changes.quantity.difference)} units (
                        {formatPercentage(simulation.changes.quantity.percentChange, {
                          showSign: true,
                        })}
                        )
                      </td>
                      <td data-label="Direction">
                        <span
                          className={`sim-pill sim-pill--${simulation.changes.quantity.direction}`}
                        >
                          <DirectionIcon direction={simulation.changes.quantity.direction} />
                          <span>{getDirectionLabel(simulation.changes.quantity.direction)}</span>
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td data-label="Metric">
                        <strong>Monthly revenue</strong>
                      </td>
                      <td data-label="Current scenario" className="table-number">
                        {formatCurrency(simulation.current.revenue, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}
                      </td>
                      <td data-label="Proposed scenario" className="table-number">
                        {formatCurrency(simulation.proposed.revenue, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}
                      </td>
                      <td data-label="Difference" className="table-number">
                        {formatSignedCurrency(simulation.changes.revenue.difference, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}{' '}
                        ({formatPercentage(simulation.changes.revenue.percentChange, { showSign: true })})
                      </td>
                      <td data-label="Direction">
                        <span
                          className={`sim-pill sim-pill--${simulation.changes.revenue.direction}`}
                        >
                          <DirectionIcon direction={simulation.changes.revenue.direction} />
                          <span>{getDirectionLabel(simulation.changes.revenue.direction)}</span>
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td data-label="Metric">
                        <strong>Total product cost</strong>
                      </td>
                      <td data-label="Current scenario" className="table-number">
                        {formatCurrency(simulation.current.totalCost, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}
                      </td>
                      <td data-label="Proposed scenario" className="table-number">
                        {formatCurrency(simulation.proposed.totalCost, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}
                      </td>
                      <td data-label="Difference" className="table-number">
                        {formatSignedCurrency(simulation.changes.totalCost.difference, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}{' '}
                        ({formatPercentage(simulation.changes.totalCost.percentChange, { showSign: true })})
                      </td>
                      <td data-label="Direction">
                        <span
                          className={`sim-pill sim-pill--${simulation.changes.totalCost.direction}`}
                        >
                          <DirectionIcon direction={simulation.changes.totalCost.direction} />
                          <span>{getDirectionLabel(simulation.changes.totalCost.direction)}</span>
                        </span>
                      </td>
                    </tr>

                    <tr className="sim-comparison-table__profit-row">
                      <td data-label="Metric">
                        <strong>Gross profit</strong>
                      </td>
                      <td data-label="Current scenario" className="table-number">
                        {formatCurrency(simulation.current.grossProfit, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}
                      </td>
                      <td data-label="Proposed scenario" className="table-number">
                        {formatCurrency(simulation.proposed.grossProfit, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}
                      </td>
                      <td data-label="Difference" className="table-number">
                        {formatSignedCurrency(simulation.changes.grossProfit.difference, {
                          currency: activeCurrency,
                          maximumFractionDigits: currencyDigits,
                        })}{' '}
                        ({formatPercentage(simulation.changes.grossProfit.percentChange, { showSign: true })})
                      </td>
                      <td data-label="Direction">
                        <span
                          className={`sim-pill sim-pill--${simulation.changes.grossProfit.direction}`}
                        >
                          <DirectionIcon
                            direction={simulation.changes.grossProfit.direction}
                          />
                          <span>{getDirectionLabel(simulation.changes.grossProfit.direction)}</span>
                        </span>
                      </td>
                    </tr>

                    <tr>
                      <td data-label="Metric">
                        <strong>Profit margin</strong>
                      </td>
                      <td data-label="Current scenario" className="table-number">
                        {formatPercentage(simulation.current.profitMargin)}
                      </td>
                      <td data-label="Proposed scenario" className="table-number">
                        {formatPercentage(simulation.proposed.profitMargin)}
                      </td>
                      <td data-label="Difference" className="table-number">
                        {formatPercentage(simulation.changes.profitMargin.difference, {
                          showSign: true,
                        }).replace('%', ' pp')}
                      </td>
                      <td data-label="Direction">
                        <span
                          className={`sim-pill sim-pill--${simulation.changes.profitMargin.direction}`}
                        >
                          <DirectionIcon
                            direction={simulation.changes.profitMargin.direction}
                          />
                          <span>{getDirectionLabel(simulation.changes.profitMargin.direction)}</span>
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
              <h3>Enter a valid positive selling price to compare scenarios</h3>
              <p>
                Current baseline for <strong>{selectedProduct.name}</strong>:{' '}
                {formatQuantity(baselineMetrics.quantity)} units,{' '}
                {formatCurrency(baselineMetrics.revenue, {
                  currency: activeCurrency,
                  maximumFractionDigits: currencyDigits,
                })}{' '}
                revenue, and{' '}
                {formatCurrency(baselineMetrics.grossProfit, {
                  currency: activeCurrency,
                  maximumFractionDigits: currencyDigits,
                })}{' '}
                gross profit ({formatPercentage(baselineMetrics.profitMargin)} margin).
              </p>
            </div>
          )}

          <SimulationAssumptions
            productName={selectedProduct.name}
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
