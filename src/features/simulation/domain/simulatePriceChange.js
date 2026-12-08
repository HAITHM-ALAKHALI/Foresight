import { DEFAULT_PRICE_ELASTICITY } from '../../../data/reference/coffeeBenchmark.js'
import { isSupportedPriceElasticity } from '../../../domain/validation.js'

const CHANGE_EPSILON = 1e-9

function assertFiniteNumber(value, fieldName) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${fieldName} must be a finite number.`)
  }
}

function assertPositiveNumber(value, fieldName) {
  assertFiniteNumber(value, fieldName)
  if (value <= 0) {
    throw new RangeError(`${fieldName} must be greater than zero.`)
  }
}

function assertNonNegativeNumber(value, fieldName) {
  assertFiniteNumber(value, fieldName)
  if (value < 0) {
    throw new RangeError(`${fieldName} must be zero or greater.`)
  }
}

export function getChangeDirection(difference) {
  if (difference > CHANGE_EPSILON) {
    return 'increase'
  }
  if (difference < -CHANGE_EPSILON) {
    return 'decrease'
  }
  return 'unchanged'
}

export function calculateScenarioMetrics({ price, unitCost, quantity }) {
  assertPositiveNumber(price, 'price')
  assertNonNegativeNumber(unitCost, 'unitCost')
  assertNonNegativeNumber(quantity, 'quantity')

  const revenue = price * quantity
  const totalCost = unitCost * quantity
  const grossProfit = revenue - totalCost
  const profitMargin = revenue === 0 ? 0 : (grossProfit / revenue) * 100

  if (![revenue, totalCost, grossProfit, profitMargin].every(Number.isFinite)) {
    throw new RangeError('Scenario calculations exceed the supported numeric range.')
  }

  return {
    price,
    unitCost,
    quantity,
    revenue,
    totalCost,
    grossProfit,
    profitMargin,
  }
}

export function buildMetricComparison(currentValue, proposedValue) {
  const rawDifference = proposedValue - currentValue

  if (!Number.isFinite(rawDifference)) {
    throw new RangeError('Scenario differences exceed the supported numeric range.')
  }

  const direction = getChangeDirection(rawDifference)
  const difference = direction === 'unchanged' ? 0 : rawDifference
  const percentChange =
    direction === 'unchanged' || currentValue === 0
      ? 0
      : (difference / Math.abs(currentValue)) * 100

  if (!Number.isFinite(percentChange)) {
    throw new RangeError(
      'Scenario percentage changes exceed the supported numeric range.',
    )
  }

  return {
    difference,
    percentChange,
    direction,
  }
}

/**
 * Deterministic constant-elasticity pricing simulation:
 * Q1 = Q0 * (P1 / P0)^E
 *
 * Preserves full floating-point precision across all intermediate calculations.
 * Callers should round values only when formatting for display.
 */
export function simulatePriceChange(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Simulation input must be an object.')
  }

  const {
    currentPrice,
    unitCost,
    currentQuantity,
    proposedPrice,
    priceElasticity = DEFAULT_PRICE_ELASTICITY,
  } = input

  assertPositiveNumber(currentPrice, 'currentPrice')
  assertPositiveNumber(proposedPrice, 'proposedPrice')
  assertNonNegativeNumber(unitCost, 'unitCost')
  assertNonNegativeNumber(currentQuantity, 'currentQuantity')
  assertFiniteNumber(priceElasticity, 'priceElasticity')

  if (!isSupportedPriceElasticity(priceElasticity)) {
    throw new RangeError(
      'priceElasticity must be a finite negative number for ordinary demand.',
    )
  }

  const priceRatio = proposedPrice / currentPrice
  const estimatedQuantity =
    currentQuantity === 0 ? 0 : currentQuantity * priceRatio ** priceElasticity

  if (!Number.isFinite(estimatedQuantity) || estimatedQuantity < 0) {
    throw new RangeError('Estimated demand is outside the supported numeric range.')
  }

  const current = calculateScenarioMetrics({
    price: currentPrice,
    unitCost,
    quantity: currentQuantity,
  })

  const proposed = calculateScenarioMetrics({
    price: proposedPrice,
    unitCost,
    quantity: estimatedQuantity,
  })

  return {
    assumptions: {
      priceElasticity,
      unitCostConstant: true,
      priceRatio,
    },
    current,
    proposed,
    changes: {
      price: buildMetricComparison(current.price, proposed.price),
      quantity: buildMetricComparison(current.quantity, proposed.quantity),
      revenue: buildMetricComparison(current.revenue, proposed.revenue),
      totalCost: buildMetricComparison(current.totalCost, proposed.totalCost),
      grossProfit: buildMetricComparison(current.grossProfit, proposed.grossProfit),
      profitMargin: buildMetricComparison(current.profitMargin, proposed.profitMargin),
    },
  }
}

/**
 * Safely validates user-entered proposed price strings or numbers for the UI
 * without throwing uncaught exceptions on incomplete or invalid input.
 */
export function evaluatePriceSimulation({ product, proposedPriceInput }) {
  if (!product || typeof product !== 'object') {
    return {
      isValid: false,
      error: 'Select a valid product to run the simulation.',
      errorCode: 'invalid_product',
      simulation: null,
    }
  }

  const rawText =
    typeof proposedPriceInput === 'string'
      ? proposedPriceInput.trim()
      : String(proposedPriceInput ?? '').trim()

  if (rawText === '') {
    return {
      isValid: false,
      error: 'Enter a proposed selling price greater than zero.',
      errorCode: 'empty',
      simulation: null,
    }
  }

  const parsedPrice =
    typeof proposedPriceInput === 'number' ? proposedPriceInput : Number(rawText)

  if (!Number.isFinite(parsedPrice)) {
    return {
      isValid: false,
      error: 'Proposed price must be a valid number.',
      errorCode: 'not_a_number',
      simulation: null,
    }
  }

  if (parsedPrice <= 0) {
    return {
      isValid: false,
      error: 'Proposed selling price must be greater than zero.',
      errorCode: 'non_positive',
      simulation: null,
    }
  }

  const priceElasticity = product.priceElasticity ?? DEFAULT_PRICE_ELASTICITY

  if (!isSupportedPriceElasticity(priceElasticity)) {
    return {
      isValid: false,
      error:
        'Price elasticity must be a finite negative number for ordinary demand.',
      errorCode: 'invalid_elasticity',
      simulation: null,
    }
  }

  try {
    const simulation = simulatePriceChange({
      currentPrice: product.price,
      unitCost: product.unitCost,
      currentQuantity: product.monthlySales,
      proposedPrice: parsedPrice,
      priceElasticity,
    })

    return {
      isValid: true,
      error: null,
      errorCode: null,
      simulation,
    }
  } catch (error) {
    return {
      isValid: false,
      error:
        error instanceof Error
          ? error.message
          : 'Unable to calculate scenario for this price.',
      errorCode: 'calculation',
      simulation: null,
    }
  }
}
