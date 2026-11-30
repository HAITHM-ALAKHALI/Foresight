import { formatCurrency } from '../../../utils/formatCurrency.js'
import {
  formatPercentage,
  formatQuantity,
} from '../../../utils/formatSimulationMetrics.js'

export function ScenarioComparisonChart({
  current,
  proposed,
  changes,
  currencyCode = 'USD',
  maximumFractionDigits = 2,
}) {
  const financialCeiling = Math.max(
    current.revenue,
    proposed.revenue,
    current.totalCost,
    proposed.totalCost,
    Math.abs(current.grossProfit),
    Math.abs(proposed.grossProfit),
    1,
  )

  const quantityCeiling = Math.max(current.quantity, proposed.quantity, 1)

  const financialRows = [
    {
      id: 'revenue',
      label: 'Monthly revenue',
      currentValue: current.revenue,
      proposedValue: proposed.revenue,
      change: changes.revenue,
    },
    {
      id: 'totalCost',
      label: 'Total cost',
      currentValue: current.totalCost,
      proposedValue: proposed.totalCost,
      change: changes.totalCost,
    },
    {
      id: 'grossProfit',
      label: 'Gross profit',
      currentValue: current.grossProfit,
      proposedValue: proposed.grossProfit,
      change: changes.grossProfit,
    },
  ]

  return (
    <div
      className="sim-chart"
      role="region"
      aria-label="Current versus proposed scenario visual comparison"
    >
      <div className="sim-chart__header">
        <div>
          <span className="eyebrow">VISUAL COMPARISON</span>
          <h3>Current baseline vs. proposed scenario</h3>
        </div>
        <div className="sim-chart__legend" aria-hidden="true">
          <span>
            <i className="sim-chart__swatch sim-chart__swatch--current" /> Current
          </span>
          <span>
            <i className="sim-chart__swatch sim-chart__swatch--proposed" /> Proposed
          </span>
        </div>
      </div>

      <div className="sim-chart__rows">
        {financialRows.map((row) => {
          const currentWidth = Math.max(
            4,
            Math.min(100, (Math.max(0, row.currentValue) / financialCeiling) * 100),
          )
          const proposedWidth = Math.max(
            4,
            Math.min(100, (Math.max(0, row.proposedValue) / financialCeiling) * 100),
          )

          return (
            <div className="sim-chart__group" key={row.id}>
              <div className="sim-chart__group-head">
                <strong>{row.label}</strong>
                <span className={`sim-pill sim-pill--${row.change.direction}`}>
                  {row.change.direction === 'unchanged'
                    ? 'Unchanged (0.0%)'
                    : `${row.change.direction === 'increase' ? 'Increased' : 'Decreased'} (${formatPercentage(row.change.percentChange, { showSign: true })})`}
                </span>
              </div>

              <div className="sim-chart__bar-row">
                <span className="sim-chart__bar-tag">Current</span>
                <div className="sim-chart__track">
                  <div
                    className="sim-chart__fill sim-chart__fill--current"
                    style={{ width: `${currentWidth}%` }}
                  />
                </div>
                <span className="sim-chart__bar-val">
                  {formatCurrency(row.currentValue, {
                    currency: currencyCode,
                    maximumFractionDigits,
                  })}
                </span>
              </div>

              <div className="sim-chart__bar-row">
                <span className="sim-chart__bar-tag">Proposed</span>
                <div className="sim-chart__track">
                  <div
                    className={`sim-chart__fill sim-chart__fill--proposed sim-chart__fill--${row.change.direction}`}
                    style={{ width: `${proposedWidth}%` }}
                  />
                </div>
                <span className="sim-chart__bar-val">
                  {formatCurrency(row.proposedValue, {
                    currency: currencyCode,
                    maximumFractionDigits,
                  })}
                </span>
              </div>
            </div>
          )
        })}

        <div className="sim-chart__group">
          <div className="sim-chart__group-head">
            <strong>Estimated monthly demand (units)</strong>
            <span className={`sim-pill sim-pill--${changes.quantity.direction}`}>
              {changes.quantity.direction === 'unchanged'
                ? 'Unchanged (0.0%)'
                : `${changes.quantity.direction === 'increase' ? 'Increased' : 'Decreased'} (${formatPercentage(changes.quantity.percentChange, { showSign: true })})`}
            </span>
          </div>

          <div className="sim-chart__bar-row">
            <span className="sim-chart__bar-tag">Current</span>
            <div className="sim-chart__track">
              <div
                className="sim-chart__fill sim-chart__fill--current"
                style={{
                  width: `${Math.max(4, (current.quantity / quantityCeiling) * 100)}%`,
                }}
              />
            </div>
            <span className="sim-chart__bar-val">
              {formatQuantity(current.quantity)} units
            </span>
          </div>

          <div className="sim-chart__bar-row">
            <span className="sim-chart__bar-tag">Proposed</span>
            <div className="sim-chart__track">
              <div
                className={`sim-chart__fill sim-chart__fill--proposed sim-chart__fill--${changes.quantity.direction}`}
                style={{
                  width: `${Math.max(4, (proposed.quantity / quantityCeiling) * 100)}%`,
                }}
              />
            </div>
            <span className="sim-chart__bar-val">
              {formatQuantity(proposed.quantity)} units
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
