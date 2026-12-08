import { useLanguage } from '../../../i18n/useLanguage.js'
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
  const { t } = useLanguage()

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
      label: t('chart.rows.revenue'),
      currentValue: current.revenue,
      proposedValue: proposed.revenue,
      change: changes.revenue,
    },
    {
      id: 'totalCost',
      label: t('chart.rows.totalCost'),
      currentValue: current.totalCost,
      proposedValue: proposed.totalCost,
      change: changes.totalCost,
    },
    {
      id: 'grossProfit',
      label: t('chart.rows.profit'),
      currentValue: current.grossProfit,
      proposedValue: proposed.grossProfit,
      change: changes.grossProfit,
    },
  ]

  function changeLabel(change) {
    if (change.direction === 'unchanged') {
      return t('chart.unchanged')
    }

    return (
      <>
        {t(change.direction === 'increase' ? 'chart.increased' : 'chart.decreased')}{' '}
        <bdi dir="ltr">
          ({formatPercentage(change.percentChange, { showSign: true })})
        </bdi>
      </>
    )
  }

  return (
    <div
      className="sim-chart"
      role="region"
      aria-label={t('chart.aria')}
    >
      <div className="sim-chart__header">
        <div>
          <span className="eyebrow">{t('chart.eyebrow')}</span>
          <h3>{t('chart.title')}</h3>
        </div>
        <div className="sim-chart__legend" aria-hidden="true">
          <span>
            <i className="sim-chart__swatch sim-chart__swatch--current" /> {t('chart.current')}
          </span>
          <span>
            <i className="sim-chart__swatch sim-chart__swatch--proposed" /> {t('chart.proposed')}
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
                  {changeLabel(row.change)}
                </span>
              </div>

              <div className="sim-chart__bar-row">
                <span className="sim-chart__bar-tag">{t('chart.current')}</span>
                <div className="sim-chart__track">
                  <div
                    className="sim-chart__fill sim-chart__fill--current"
                    style={{ width: `${currentWidth}%` }}
                  />
                </div>
                <span className="sim-chart__bar-val">
                  <bdi dir="ltr">
                    {formatCurrency(row.currentValue, {
                      currency: currencyCode,
                      maximumFractionDigits,
                    })}
                  </bdi>
                </span>
              </div>

              <div className="sim-chart__bar-row">
                <span className="sim-chart__bar-tag">{t('chart.proposed')}</span>
                <div className="sim-chart__track">
                  <div
                    className={`sim-chart__fill sim-chart__fill--proposed sim-chart__fill--${row.change.direction}`}
                    style={{ width: `${proposedWidth}%` }}
                  />
                </div>
                <span className="sim-chart__bar-val">
                  <bdi dir="ltr">
                    {formatCurrency(row.proposedValue, {
                      currency: currencyCode,
                      maximumFractionDigits,
                    })}
                  </bdi>
                </span>
              </div>
            </div>
          )
        })}

        <div className="sim-chart__group">
          <div className="sim-chart__group-head">
            <strong>{t('chart.rows.demand')}</strong>
            <span className={`sim-pill sim-pill--${changes.quantity.direction}`}>
              {changeLabel(changes.quantity)}
            </span>
          </div>

          <div className="sim-chart__bar-row">
            <span className="sim-chart__bar-tag">{t('chart.current')}</span>
            <div className="sim-chart__track">
              <div
                className="sim-chart__fill sim-chart__fill--current"
                style={{
                  width: `${Math.max(4, (current.quantity / quantityCeiling) * 100)}%`,
                }}
              />
            </div>
            <span className="sim-chart__bar-val">
              <bdi dir="ltr">{formatQuantity(current.quantity)}</bdi>{' '}
              {t('common.units')}
            </span>
          </div>

          <div className="sim-chart__bar-row">
            <span className="sim-chart__bar-tag">{t('chart.proposed')}</span>
            <div className="sim-chart__track">
              <div
                className={`sim-chart__fill sim-chart__fill--proposed sim-chart__fill--${changes.quantity.direction}`}
                style={{
                  width: `${Math.max(4, (proposed.quantity / quantityCeiling) * 100)}%`,
                }}
              />
            </div>
            <span className="sim-chart__bar-val">
              <bdi dir="ltr">{formatQuantity(proposed.quantity)}</bdi>{' '}
              {t('common.units')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
