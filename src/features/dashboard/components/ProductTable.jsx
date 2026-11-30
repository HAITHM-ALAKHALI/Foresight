import { ArrowUpRight, SlidersHorizontal } from 'lucide-react'
import { formatCurrency } from '../../../utils/formatCurrency'

export function ProductTable({
  products,
  currencyCode = 'USD',
  selectedProductId,
  onInspect,
  onSimulate,
}) {
  return (
    <div className="product-table-wrap">
      <table className="product-table">
        <thead>
          <tr>
            <th scope="col">PRODUCT</th>
            <th scope="col">CURRENT PRICE</th>
            <th scope="col">UNIT COST</th>
            <th scope="col">AVG. MONTHLY SALES</th>
            <th scope="col"><span className="visually-hidden">Action</span></th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => {
            const isSelected = product.id === selectedProductId
            return (
              <tr
                key={product.id}
                className={isSelected ? 'product-table__row--selected' : undefined}
              >
                <td className="product-table__product" data-label="Product">
                  <span className={`product-avatar product-avatar--${product.tone}`}>
                    {product.monogram}
                  </span>
                  <span className="product-table__name">
                    <strong>{product.name}</strong>
                    <small>{product.category}</small>
                  </span>
                </td>
                <td data-label="Current price">
                  <span className="table-number">
                    {formatCurrency(product.price, { currency: currencyCode })}
                  </span>
                </td>
                <td data-label="Unit cost">
                  <span className="table-number table-number--muted">
                    {formatCurrency(product.unitCost, { currency: currencyCode })}
                  </span>
                </td>
                <td data-label="Avg. monthly sales">
                  <span className="sales-number">{product.monthlySales}</span>
                  <span className="sales-unit"> units</span>
                </td>
                <td className="product-table__action">
                  <div className="product-table__action-group">
                    {onSimulate && (
                      <button
                        className="simulate-row-button"
                        type="button"
                        onClick={() => onSimulate(product)}
                        aria-label={`Simulate price for ${product.name}`}
                      >
                        <SlidersHorizontal size={13} />
                        <span>Simulate</span>
                      </button>
                    )}
                    <button
                      className="inspect-button"
                      type="button"
                      onClick={() => onInspect(product)}
                      aria-label={`Inspect ${product.name}`}
                    >
                      <span>Inspect</span>
                      <ArrowUpRight size={15} />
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
