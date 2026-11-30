import { formatCurrency } from './formatCurrency.js'

export function formatQuantity(quantity, { maximumFractionDigits = 1 } = {}) {
  if (typeof quantity !== 'number' || !Number.isFinite(quantity)) {
    throw new TypeError('Quantity must be a finite number.')
  }

  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(quantity)
}

export function formatSignedQuantity(quantity, { maximumFractionDigits = 1 } = {}) {
  if (typeof quantity !== 'number' || !Number.isFinite(quantity)) {
    throw new TypeError('Quantity must be a finite number.')
  }

  if (Math.abs(quantity) < 1e-9) {
    return '0'
  }

  const sign = quantity > 0 ? '+' : '−'
  return `${sign}${formatQuantity(Math.abs(quantity), { maximumFractionDigits })}`
}

export function formatPercentage(
  value,
  { minimumFractionDigits = 1, maximumFractionDigits = 1, showSign = false } = {},
) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError('Percentage value must be a finite number.')
  }

  if (Math.abs(value) < 1e-9) {
    return '0.0%'
  }

  const formattedMagnitude = new Intl.NumberFormat('en-US', {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(Math.abs(value))

  if (!showSign) {
    return `${value < 0 ? '−' : ''}${formattedMagnitude}%`
  }

  const sign = value > 0 ? '+' : '−'
  return `${sign}${formattedMagnitude}%`
}

export function formatSignedCurrency(
  amount,
  { currency = 'USD', maximumFractionDigits = 2 } = {},
) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    throw new TypeError('Currency amount must be a finite number.')
  }

  if (Math.abs(amount) < 1e-9) {
    return formatCurrency(0, { currency, maximumFractionDigits })
  }

  const sign = amount > 0 ? '+' : '−'
  return `${sign}${formatCurrency(Math.abs(amount), {
    currency,
    maximumFractionDigits,
  })}`
}
