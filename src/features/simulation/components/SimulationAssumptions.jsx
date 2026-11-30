import { Info } from 'lucide-react'
import { useLanguage } from '../../../i18n/useLanguage.js'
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
  const { t } = useLanguage()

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
          <span className="eyebrow">{t('assumptions.eyebrow')}</span>
          <h3 id="sim-assumptions-heading">
            {t('assumptions.title')}
          </h3>
        </div>
      </div>

      <div className="sim-assumptions__formula-box">
        <div className="sim-assumptions__formula">
          <span className="sim-assumptions__formula-label">{t('assumptions.equationLabel')}</span>
          <code dir="ltr">Q1 = Q0 × (P1 / P0)^E</code>
        </div>
        {proposed && assumptions && (
          <div className="sim-assumptions__formula">
            <span className="sim-assumptions__formula-label">
              {t('assumptions.appliedTo', { product: productName })}
            </span>
            <code dir="ltr">
              {formatQuantity(proposed.quantity)}{' '}
              <bdi>{t('common.units')}</bdi>{' '}
              ≈{' '}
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
          <strong>
            {t('assumptions.items.elasticity.strong', {
              elasticity: assumptions?.priceElasticity ?? -1.2,
            })}
          </strong>{' '}
          {t('assumptions.items.elasticity.text')}
        </li>
        <li>
          <strong>{t('assumptions.items.demand.strong')}</strong>{' '}
          {t('assumptions.items.demand.text')}
        </li>
        <li>
          <strong>{t('assumptions.items.cost.strong')}</strong>{' '}
          {t('assumptions.items.cost.text', {
            cost: formatCurrency(current.unitCost, {
              currency: currencyCode,
              maximumFractionDigits,
            }),
          })}
        </li>
        <li>
          <strong>{t('assumptions.items.market.strong')}</strong>{' '}
          {t('assumptions.items.market.text')}
        </li>
      </ul>
    </aside>
  )
}
