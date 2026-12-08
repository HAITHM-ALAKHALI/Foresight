import { useLanguage } from '../../../i18n/useLanguage.js'
import {
  formatPercentage,
  formatSignedQuantity,
} from '../../../utils/formatSimulationMetrics.js'

/**
 * Renders a demand difference as separately isolated numeric segments. The
 * localized unit word stays outside the LTR numeric runs, so Arabic RTL does
 * not reorder the minus sign, percentage, or parentheses around the unit.
 */
export function DemandDifference({ difference, percentage }) {
  const { t } = useLanguage()

  return (
    <>
      <bdi dir="ltr">{formatSignedQuantity(difference)}</bdi>{' '}
      {t('common.units')}{' '}
      <bdi dir="ltr">
        ({formatPercentage(percentage, { showSign: true })})
      </bdi>
    </>
  )
}
