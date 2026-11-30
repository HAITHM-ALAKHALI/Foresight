function assertNonNegativeNumber(value, field, productIndex) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(
      `Product at index ${productIndex} must have a finite numeric ${field}.`,
    )
  }

  if (value < 0) {
    throw new RangeError(
      `Product at index ${productIndex} must have a non-negative ${field}.`,
    )
  }
}

/**
 * Aggregates the current catalog for the overview cards.
 * estimatedProfit is product revenue less product costs; it excludes overhead,
 * taxes, shipping, and other operating expenses.
 */
export function calculateDashboardMetrics(products) {
  if (!Array.isArray(products)) {
    throw new TypeError('Products must be provided as an array.')
  }

  let monthlyUnits = 0
  let revenue = 0
  let estimatedProfit = 0

  for (const [index, product] of products.entries()) {
    if (product === null || typeof product !== 'object' || Array.isArray(product)) {
      throw new TypeError(`Product at index ${index} must be an object.`)
    }

    assertNonNegativeNumber(product.price, 'price', index)
    assertNonNegativeNumber(product.unitCost, 'unitCost', index)
    assertNonNegativeNumber(product.monthlySales, 'monthlySales', index)

    monthlyUnits += product.monthlySales
    revenue += product.price * product.monthlySales
    estimatedProfit += (product.price - product.unitCost) * product.monthlySales
  }

  if (![monthlyUnits, revenue, estimatedProfit].every(Number.isFinite)) {
    throw new RangeError('The aggregated dashboard metrics exceed the supported numeric range.')
  }

  return {
    productCount: products.length,
    monthlyUnits,
    revenue,
    estimatedProfit,
  }
}
