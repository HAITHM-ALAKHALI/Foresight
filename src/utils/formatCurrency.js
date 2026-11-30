const formatterCache = new Map()

export function formatCurrency(
  amount,
  { currency = 'USD', maximumFractionDigits = 2 } = {},
) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    throw new TypeError('Currency amount must be a finite number.')
  }

  if (!Number.isInteger(maximumFractionDigits) || maximumFractionDigits < 0) {
    throw new RangeError('maximumFractionDigits must be a non-negative integer.')
  }

  const cacheKey = `${currency}:${maximumFractionDigits}`
  let formatter = formatterCache.get(cacheKey)

  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits,
    })
    formatterCache.set(cacheKey, formatter)
  }

  return formatter.format(amount)
}
