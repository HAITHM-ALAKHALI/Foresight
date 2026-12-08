const formatterCache = new Map()

const COMPACT_THRESHOLD = 1e6
const SCIENTIFIC_THRESHOLD = 1e15

function resolveNotation(amount, notation) {
  if (
    notation === 'compact' ||
    notation === 'standard' ||
    notation === 'scientific'
  ) {
    return notation
  }

  const magnitude = Math.abs(amount)

  if (magnitude >= SCIENTIFIC_THRESHOLD) {
    return 'scientific'
  }

  return magnitude >= COMPACT_THRESHOLD ? 'compact' : 'standard'
}

export function formatCurrency(
  amount,
  { currency = 'USD', maximumFractionDigits = 2, notation = 'auto' } = {},
) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    throw new TypeError('Currency amount must be a finite number.')
  }

  if (!Number.isInteger(maximumFractionDigits) || maximumFractionDigits < 0) {
    throw new RangeError('maximumFractionDigits must be a non-negative integer.')
  }

  const resolvedNotation = resolveNotation(amount, notation)
  const effectiveFractionDigits =
    resolvedNotation === 'compact' || resolvedNotation === 'scientific'
      ? Math.min(maximumFractionDigits, 1)
      : maximumFractionDigits
  const cacheKey = `${currency}:${effectiveFractionDigits}:${resolvedNotation}`
  let formatter = formatterCache.get(cacheKey)

  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: effectiveFractionDigits,
      notation: resolvedNotation,
    })
    formatterCache.set(cacheKey, formatter)
  }

  if (amount === 0) {
    return formatter.format(0)
  }

  // A real non-zero amount below the smallest displayed currency unit must not
  // be shown as zero. Use a language-neutral "less than" form so the sign and
  // magnitude remain honest in both English and Arabic.
  const zeroText = formatter.format(0)
  const magnitudeText = formatter.format(Math.abs(amount))

  if (magnitudeText === zeroText) {
    const smallestUnit = formatter.format(10 ** -effectiveFractionDigits)
    const sign = amount < 0 ? '-' : ''
    return `${sign}<${smallestUnit}`
  }

  return formatter.format(amount)
}
