import { Info } from 'lucide-react'
import { formatCurrency } from '../../../utils/formatCurrency.js'
import { formatQuantity } from '../../../utils/formatSimulationMetrics.js'

export function SimulationAssumptions({
  productName,
  current,
  proposed,
  assumptions,
  currencyCode = 'USD',
  maximumFractionDigits = 2,
}) {
  return (
    <aside
      className="sim-assumptions"
      aria-labelledby="sim-assumptions-heading"
    >
      <div className="sim-assumptions__head">
        <span className="sim-assumptions__icon" aria-hidden="true">
          <Info size={18} />
        </span>
        <div>
          <span className="eyebrow">MODEL ASSUMPTIONS & LIMITATIONS</span>
          <h3 id="sim-assumptions-heading">
            How this constant-elasticity estimate is calculated
          </h3>
        </div>
      </div>

      <div className="sim-assumptions__formula-box">
        <div className="sim-assumptions__formula">
          <span className="sim-assumptions__formula-label">Demand equation</span>
          <code>Q1 = Q0 × (P1 / P0)^E</code>
        </div>
        {proposed && assumptions && (
          <div className="sim-assumptions__formula">
            <span className="sim-assumptions__formula-label">
              Applied to {productName}
            </span>
            <code>
              {formatQuantity(proposed.quantity)} units ≈{' '}
              {formatQuantity(current.quantity)} × (
              {formatCurrency(proposed.price, {
                currency: currencyCode,
                maximumFractionDigits,
              })}{' '}
              /{' '}
              {formatCurrency(current.price, {
                currency: currencyCode,
                maximumFractionDigits,
              })}
              )^{assumptions.priceElasticity}
            </code>
          </div>
        )}
      </div>

      <ul className="sim-assumptions__list">
        <li>
          <strong>Illustrative price elasticity (E = {assumptions?.priceElasticity ?? -1.2}):</strong>{' '}
          The elasticity coefficient is an illustrative planning assumption, not a verified
          empirical measurement of your local market.
        </li>
        <li>
          <strong>Estimated demand is not guaranteed:</strong>{' '}
          Projected unit sales (<code>Q1</code>) represent a mathematical scenario estimate
          and should never be treated as guaranteed future demand.
        </li>
        <li>
          <strong>Constant unit cost & full precision:</strong>{' '}
          Unit cost ({formatCurrency(current.unitCost, {
            currency: currencyCode,
            maximumFractionDigits,
          })}
          ) is held constant across both scenarios in this initial MVP. Full decimal
          precision is preserved during intermediate calculations and rounded only for
          display.
        </li>
        <li>
          <strong>Unmodeled market factors:</strong>{' '}
          Competitor price responses, seasonality, promotions, customer income changes,
          inventory constraints, and store operating overhead are not modeled here.
        </li>
      </ul>
    </aside>
  )
}
