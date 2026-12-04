function assertArray(value, label) {
  if (!Array.isArray(value)) {
    throw new TypeError(`${label} must be provided as an array.`)
  }
}

/**
 * Maps repository domain products back to the compact view model expected by the
 * existing dashboard table, modal, metrics, and simulator. The underlying values
 * are not changed; monthly units are joined from the business's sales records.
 */
export function toDashboardProducts(products, salesRecords) {
  assertArray(products, 'Products')
  assertArray(salesRecords, 'Sales records')

  const unitsByProductId = new Map()

  for (const record of salesRecords) {
    unitsByProductId.set(
      record.productId,
      (unitsByProductId.get(record.productId) ?? 0) + record.unitsSold,
    )
  }

  return products.map((product) => ({
    id: product.id,
    name: product.name?.en ?? '',
    category: product.category?.en ?? '',
    sku: product.sku,
    price: product.price.amount,
    unitCost: product.unitCost.amount,
    monthlySales: unitsByProductId.get(product.id) ?? 0,
    priceElasticity: product.priceElasticity,
    suggestedPrice: product.suggestedPrice?.amount,
    tone: product.visual?.tone,
    monogram: product.visual?.monogram,
  }))
}
