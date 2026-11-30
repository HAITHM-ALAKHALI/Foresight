import { ArrowUpRight, SlidersHorizontal, X } from 'lucide-react'
import { useLanguage } from '../../../i18n/useLanguage.js'
import { formatCurrency } from '../../../utils/formatCurrency'

export function ProductDetailModal({
  product,
  currencyCode = 'USD',
  onClose,
  onSimulate,
}) {
  const { t, productText } = useLanguage()

  if (!product) return null

  const productName = productText(product, 'name')

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="product-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
      >
        <button className="product-modal__close" type="button" onClick={onClose} aria-label={t('modal.close')}>
          <X size={19} />
        </button>
        <span className={`product-avatar product-avatar--large product-avatar--${product.tone}`}>
          {product.monogram}
        </span>
        <div className="product-modal__eyebrow">{productText(product, 'category')} <span>·</span> {product.sku}</div>
        <h2 id="product-modal-title">{productName}</h2>
        <p className="product-modal__intro">
          {t('modal.intro')}
        </p>
        <div className="product-modal__stats">
          <div>
            <span>{t('modal.currentPrice')}</span>
            <strong>{formatCurrency(product.price, { currency: currencyCode })}</strong>
          </div>
          <div>
            <span>{t('modal.unitCost')}</span>
            <strong>{formatCurrency(product.unitCost, { currency: currencyCode })}</strong>
          </div>
          <div>
            <span>{t('modal.avgMonthlySales')}</span>
            <strong>{product.monthlySales} <small>{t('common.units')}</small></strong>
          </div>
        </div>
        <div className="product-modal__footer">
          <span><span className="status-dot" /> {t('modal.productDetails')}</span>
          <span>
            <bdi dir="ltr">
              {t('modal.assumedElasticity', { elasticity: product.priceElasticity ?? -1.2 })}
            </bdi>
          </span>
        </div>
        <div className="product-modal__actions">
          {onSimulate && (
            <button
              className="button button--primary product-modal__done"
              type="button"
              onClick={() => onSimulate(product)}
            >
              <SlidersHorizontal size={15} />
              <span>{t('modal.simulate')}</span>
            </button>
          )}
          <button
            className="button button--ghost product-modal__done"
            type="button"
            onClick={onClose}
          >
            {t('modal.done')} <ArrowUpRight className="directional-icon" size={16} />
          </button>
        </div>
      </section>
    </div>
  )
}
