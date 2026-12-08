import {
  addError,
  createValidationResult,
  isPlainObject,
} from '../../domain/validation.js'
import {
  buildMetricComparison,
  calculateScenarioMetrics,
  simulatePriceChange,
} from '../../features/simulation/domain/simulatePriceChange.js'

export const PRICING_ENGINE_ID = 'pricing.constant-elasticity'
export const PRICING_ENGINE_VERSION = '1.0.0'
export const PRICING_ENGINE_SCOPE_TYPES = Object.freeze(['product'])

// Scale-aware tolerance for validating a stored result against the engine's
// recomputation. Thirty-two ULP at the larger magnitude is enough to absorb
// normal floating-point accumulation without admitting material differences.
export const RESULT_RELATIVE_TOLERANCE = Number.EPSILON * 32

const RESULT_METRIC_FIELDS = Object.freeze([
  'price',
  'unitCost',
  'quantity',
  'revenue',
  'totalCost',
  'grossProfit',
  'profitMargin',
])

const RESULT_CHANGE_FIELDS = Object.freeze([
  'price',
  'quantity',
  'revenue',
  'totalCost',
  'grossProfit',
  'profitMargin',
])

function nearlyEqual(actual, expected) {
  if (Object.is(actual, expected)) {
    return true
  }

  if (
    typeof actual !== 'number' ||
    typeof expected !== 'number' ||
    !Number.isFinite(actual) ||
    !Number.isFinite(expected)
  ) {
    return false
  }

  const scale = Math.max(1, Math.abs(actual), Math.abs(expected))
  return Math.abs(actual - expected) <= RESULT_RELATIVE_TOLERANCE * scale
}

function checkResultMetric(actual, expected, field, errors) {
  if (!nearlyEqual(actual, expected)) {
    addError(
      errors,
      field,
      'invalid_value',
      `${field} is inconsistent with the captured simulation inputs.`,
    )
  }
}

export const PRICING_ENGINE_IDENTITY = Object.freeze({
  id: PRICING_ENGINE_ID,
  version: PRICING_ENGINE_VERSION,
})

function validatePricingInputs(inputs) {
  if (!isPlainObject(inputs)) {
    return {
      valid: false,
      errors: [
        {
          field: 'inputs',
          code: 'invalid_type',
          message: 'Pricing simulation inputs must be an object.',
        },
      ],
    }
  }

  try {
    simulatePriceChange(inputs)

    return {
      valid: true,
      errors: [],
    }
  } catch (error) {
    return {
      valid: false,
      errors: [
        {
          field: 'inputs',
          code: error instanceof TypeError ? 'invalid_input' : 'out_of_range',
          message:
            error instanceof Error
              ? error.message
              : 'Pricing simulation inputs are invalid.',
        },
      ],
    }
  }
}

function runPricingSimulation(inputs) {
  const legacyResult = simulatePriceChange(inputs)

  return {
    engine: {
      id: PRICING_ENGINE_ID,
      version: PRICING_ENGINE_VERSION,
    },
    current: legacyResult.current,
    proposed: legacyResult.proposed,
    changes: legacyResult.changes,
    assumptions: legacyResult.assumptions,
    warnings: [],
  }
}

/**
 * Validates a stored pricing result against the engine's own formulas and the
 * captured inputs. Errors are relative to the result object (for example
 * `current.revenue`), so callers can prefix them with the result's field name.
 */
export function validatePricingResultConsistency(result, inputs) {
  if (!isPlainObject(result) || !isPlainObject(inputs)) {
    return createValidationResult([
      {
        field: 'result',
        code: 'invalid_type',
        message: 'Result and inputs must be objects to validate consistency.',
      },
    ])
  }

  if (
    !isPlainObject(result.current) ||
    !isPlainObject(result.proposed) ||
    !isPlainObject(result.changes) ||
    !isPlainObject(result.assumptions)
  ) {
    return createValidationResult([
      {
        field: 'result',
        code: 'invalid_type',
        message:
          'Result must include current, proposed, changes, and assumptions objects.',
      },
    ])
  }

  const errors = []

  let expectedCurrent
  let expectedProposed

  try {
    expectedCurrent = calculateScenarioMetrics({
      price: inputs.currentPrice,
      unitCost: inputs.unitCost,
      quantity: inputs.currentQuantity,
    })
    expectedProposed = calculateScenarioMetrics({
      price: inputs.proposedPrice,
      unitCost: inputs.unitCost,
      quantity: result.proposed.quantity,
    })
  } catch {
    addError(
      errors,
      'current',
      'invalid_value',
      'Expected metrics could not be derived from the captured inputs.',
    )
    return createValidationResult(errors)
  }

  for (const metric of RESULT_METRIC_FIELDS) {
    checkResultMetric(
      result.current[metric],
      expectedCurrent[metric],
      `current.${metric}`,
      errors,
    )
    checkResultMetric(
      result.proposed[metric],
      expectedProposed[metric],
      `proposed.${metric}`,
      errors,
    )
  }

  for (const metric of RESULT_CHANGE_FIELDS) {
    let expectedChange

    try {
      expectedChange = buildMetricComparison(
        expectedCurrent[metric],
        expectedProposed[metric],
      )
    } catch {
      addError(
        errors,
        `changes.${metric}`,
        'invalid_value',
        `Expected change for ${metric} could not be derived.`,
      )
      continue
    }

    const actualChange = result.changes[metric]

    if (!isPlainObject(actualChange)) {
      addError(
        errors,
        `changes.${metric}`,
        'invalid_type',
        `changes.${metric} must be an object.`,
      )
      continue
    }

    checkResultMetric(
      actualChange.difference,
      expectedChange.difference,
      `changes.${metric}.difference`,
      errors,
    )
    checkResultMetric(
      actualChange.percentChange,
      expectedChange.percentChange,
      `changes.${metric}.percentChange`,
      errors,
    )

    if (actualChange.direction !== expectedChange.direction) {
      addError(
        errors,
        `changes.${metric}.direction`,
        'invalid_value',
        `changes.${metric}.direction is inconsistent with the captured inputs.`,
      )
    }
  }

  checkResultMetric(
    result.assumptions.priceElasticity,
    inputs.priceElasticity,
    'assumptions.priceElasticity',
    errors,
  )

  const expectedPriceRatio = inputs.proposedPrice / inputs.currentPrice
  checkResultMetric(
    result.assumptions.priceRatio,
    expectedPriceRatio,
    'assumptions.priceRatio',
    errors,
  )

  return createValidationResult(errors)
}

export const pricingConstantElasticityEngine = Object.freeze({
  id: PRICING_ENGINE_ID,
  version: PRICING_ENGINE_VERSION,
  supportedScopeTypes: PRICING_ENGINE_SCOPE_TYPES,
  validate: validatePricingInputs,
  run: runPricingSimulation,
})
