import { ArrowUpRight, SlidersHorizontal } from 'lucide-react'
import { useLanguage } from '../../../i18n/useLanguage.js'
import { formatCurrency } from '../../../utils/formatCurrency'

export function ProductTable({
  products,
  currencyCode = 'USD',
  selectedProductId,
  onInspect,
  onSimulate,
}) {
  const { t, productText } = useLanguage()

  return (
    <div className="product-table-wrap">
      <table className="product-table">
        <thead>
          <tr>
            <th scope="col">{t('catalog.columns.product')}</th>
            <th scope="col">{t('catalog.columns.currentPrice')}</th>
            <th scope="col">{t('catalog.columns.unitCost')}</th>
            <th scope="col">{t('catalog.columns.avgMonthlySales')}</th>
            <th scope="col"><span className="visually-hidden">{t('catalog.columns.action')}</span></th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => {
            const isSelected = product.id === selectedProductId
            const productName = productText(product, 'name')

            return (
              <tr
                key={product.id}
                className={isSelected ? 'product-table__row--selected' : undefined}
              >
                <td className="product-table__product" data-label={t('catalog.fields.product')}>
                  <span className={`product-avatar product-avatar--${product.tone}`}>
                    {product.monogram}
                  </span>
                  <span className="product-table__name">
                    <strong>{productName}</strong>
                    <small>{productText(product, 'category')}</small>
                  </span>
                </td>
                <td data-label={t('catalog.fields.currentPrice')}>
                  <span className="table-number">
                    {formatCurrency(product.price, { currency: currencyCode })}
                  </span>
                </td>
                <td data-label={t('catalog.fields.unitCost')}>
                  <span className="table-number table-number--muted">
                    {formatCurrency(product.unitCost, { currency: currencyCode })}
                  </span>
                </td>
                <td data-label={t('catalog.fields.avgMonthlySales')}>
                  <span className="sales-number">{product.monthlySales}</span>
                  <span className="sales-unit"> {t('common.units')}</span>
                </td>
                <td className="product-table__action">
                  <div className="product-table__action-group">
                    {onSimulate && (
                      <button
                        className="simulate-row-button"
                        type="button"
                        onClick={() => onSimulate(product)}
                        aria-label={t('catalog.simulateAria', { product: productName })}
                      >
                        <SlidersHorizontal size={13} />
                        <span>{t('catalog.simulate')}</span>
                      </button>
                    )}
                    <button
                      className="inspect-button"
                      type="button"
                      onClick={() => onInspect(product)}
                      aria-label={t('catalog.inspectAria', { product: productName })}
                    >
                      <span>{t('catalog.inspect')}</span>
                      <ArrowUpRight className="directional-icon" size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
