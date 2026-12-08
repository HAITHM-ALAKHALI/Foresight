import { formatCurrency } from './formatCurrency.js'

const COMPACT_THRESHOLD = 1e6
const SCIENTIFIC_THRESHOLD = 1e15
const SMALL_SCIENTIFIC_THRESHOLD = 1e-6
const SUB_UNIT_SIGNIFICANT_DIGITS = 4

function resolveNotation(value, notation, { smallScientific = false } = {}) {
  if (
    notation === 'compact' ||
    notation === 'standard' ||
    notation === 'scientific'
  ) {
    return notation
  }

  const magnitude = Math.abs(value)

  if (smallScientific && magnitude > 0 && magnitude < SMALL_SCIENTIFIC_THRESHOLD) {
    return 'scientific'
  }

  if (magnitude >= SCIENTIFIC_THRESHOLD) {
    return 'scientific'
  }

  return magnitude >= COMPACT_THRESHOLD ? 'compact' : 'standard'
}

function abbreviatedFractionDigits(maximumFractionDigits, notation) {
  return notation === 'compact' || notation === 'scientific'
    ? Math.min(maximumFractionDigits, 1)
    : maximumFractionDigits
}

export function formatQuantity(
  quantity,
  { maximumFractionDigits = 1, notation = 'auto' } = {},
) {
  if (typeof quantity !== 'number' || !Number.isFinite(quantity)) {
    throw new TypeError('Quantity must be a finite number.')
  }

  const magnitude = Math.abs(quantity)
  const isSubUnit = magnitude > 0 && magnitude < 1
  const resolvedNotation = resolveNotation(quantity, notation, {
    smallScientific: true,
  })
  const options = { notation: resolvedNotation }

  if (isSubUnit) {
    // A positive demand below one unit must not round to "0". Significant
    // digits keep it readable without emitting an arbitrarily long decimal.
    options.maximumSignificantDigits = SUB_UNIT_SIGNIFICANT_DIGITS
  } else {
    options.minimumFractionDigits = 0
    options.maximumFractionDigits = abbreviatedFractionDigits(
      maximumFractionDigits,
      resolvedNotation,
    )
  }

  return new Intl.NumberFormat('en-US', options).format(quantity)
}

export function formatSignedQuantity(
  quantity,
  { maximumFractionDigits = 1, notation = 'auto' } = {},
) {
  if (typeof quantity !== 'number' || !Number.isFinite(quantity)) {
    throw new TypeError('Quantity must be a finite number.')
  }

  if (Math.abs(quantity) < 1e-9) {
    return '0'
  }

  const sign = quantity > 0 ? '+' : '−'
  return `${sign}${formatQuantity(Math.abs(quantity), {
    maximumFractionDigits,
    notation,
  })}`
}

export function formatPercentage(
  value,
  {
    minimumFractionDigits = 1,
    maximumFractionDigits = 1,
    showSign = false,
    notation = 'auto',
  } = {},
) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError('Percentage value must be a finite number.')
  }

  if (Math.abs(value) < 1e-9) {
    return '0.0%'
  }

  const resolvedNotation = resolveNotation(value, notation)
  const formattedMagnitude = new Intl.NumberFormat('en-US', {
    minimumFractionDigits:
      resolvedNotation === 'compact' || resolvedNotation === 'scientific'
        ? 0
        : minimumFractionDigits,
    maximumFractionDigits: abbreviatedFractionDigits(
      maximumFractionDigits,
      resolvedNotation,
    ),
    notation: resolvedNotation,
  }).format(Math.abs(value))

  if (!showSign) {
    return `${value < 0 ? '−' : ''}${formattedMagnitude}%`
  }

  const sign = value > 0 ? '+' : '−'
  return `${sign}${formattedMagnitude}%`
}

export function formatSignedCurrency(
  amount,
  { currency = 'USD', maximumFractionDigits = 2, notation = 'auto' } = {},
) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    throw new TypeError('Currency amount must be a finite number.')
  }

  if (amount === 0) {
    return formatCurrency(0, { currency, maximumFractionDigits, notation })
  }

  const sign = amount > 0 ? '+' : '−'
  return `${sign}${formatCurrency(Math.abs(amount), {
    currency,
    maximumFractionDigits,
    notation,
  })}`
}
