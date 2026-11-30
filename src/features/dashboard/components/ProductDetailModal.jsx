import { ArrowUpRight, SlidersHorizontal, X } from 'lucide-react'
import { formatCurrency } from '../../../utils/formatCurrency'

export function ProductDetailModal({
  product,
  currencyCode = 'USD',
  onClose,
  onSimulate,
}) {
  if (!product) return null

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
        <button className="product-modal__close" type="button" onClick={onClose} aria-label="Close">
          <X size={19} />
        </button>
        <span className={`product-avatar product-avatar--large product-avatar--${product.tone}`}>
          {product.monogram}
        </span>
        <div className="product-modal__eyebrow">{product.category} <span>·</span> {product.sku}</div>
        <h2 id="product-modal-title">{product.name}</h2>
        <p className="product-modal__intro">
          A snapshot of this product’s current performance in your demonstration store.
        </p>
        <div className="product-modal__stats">
          <div>
            <span>Current price</span>
            <strong>{formatCurrency(product.price, { currency: currencyCode })}</strong>
          </div>
          <div>
            <span>Unit cost</span>
            <strong>{formatCurrency(product.unitCost, { currency: currencyCode })}</strong>
          </div>
          <div>
            <span>Avg. monthly sales</span>
            <strong>{product.monthlySales} <small>units</small></strong>
          </div>
        </div>
        <div className="product-modal__footer">
          <span><span className="status-dot" /> Product details</span>
          <span>Assumed elasticity: E = {product.priceElasticity ?? -1.2}</span>
        </div>
        <div className="product-modal__actions">
          {onSimulate && (
            <button
              className="button button--primary product-modal__done"
              type="button"
              onClick={() => onSimulate(product)}
            >
              <SlidersHorizontal size={15} />
              <span>Simulate price change</span>
            </button>
          )}
          <button
            className="button button--ghost product-modal__done"
            type="button"
            onClick={onClose}
          >
            Done <ArrowUpRight size={16} />
          </button>
        </div>
      </section>
    </div>
  )
}
