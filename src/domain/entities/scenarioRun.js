import {
  PRICING_ENGINE_ID,
  validatePricingResultConsistency,
} from '../../engines/pricingConstantElasticity/engine.js'
import { validateSimulationResult } from '../../engines/simulationEngine.js'
import {
  addError,
  assertValidEntity,
  createValidationResult,
  isPlainObject,
  isSupportedPriceElasticity,
  validateArrayOfStrings,
  validateCurrency,
  validateEnum,
  validateFiniteNumber,
  validateIsoDateTime,
  validateLocalizedText,
  validateOptionalString,
  validateRequiredString,
  validateSchemaVersion,
} from '../validation.js'

export const SCENARIO_BASELINE_SOURCES = Object.freeze(['computed', 'user'])
export const SCENARIO_BASELINE_CONFIDENCES = Object.freeze([
  'none',
  'low',
  'adequate',
])
export const SCENARIO_BASELINE_UNITS_BASES = Object.freeze(['gross'])
export const SCENARIO_SOURCE_KINDS = Object.freeze(['manual'])

const METRIC_FIELDS = Object.freeze([
  'revenue',
  'totalCost',
  'grossProfit',
  'profitMargin',
])

const CHANGE_FIELDS = Object.freeze([
  'price',
  'quantity',
  'revenue',
  'totalCost',
  'grossProfit',
  'profitMargin',
])

function validateEngineRef(value, field, errors) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  let valid = true

  if (!validateRequiredString(value.id, `${field}.id`, errors)) {
    valid = false
  }

  if (!validateRequiredString(value.version, `${field}.version`, errors)) {
    valid = false
  }

  if (value.id !== PRICING_ENGINE_ID) {
    addError(
      errors,
      `${field}.id`,
      'invalid_value',
      `${field}.id must be a supported pricing engine.`,
    )
    valid = false
  }

  return valid
}

function validateSource(value, field, errors) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  return validateEnum(
    value.kind,
    `${field}.kind`,
    SCENARIO_SOURCE_KINDS,
    errors,
  )
}

function validateMetricSet(value, field, errors) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  let valid = true

  if (
    !validateFiniteNumber(value.price, `${field}.price`, errors, {
      minimum: 0,
      exclusiveMinimum: true,
    })
  ) {
    valid = false
  }

  if (
    !validateFiniteNumber(value.unitCost, `${field}.unitCost`, errors, {
      minimum: 0,
    })
  ) {
    valid = false
  }

  if (
    !validateFiniteNumber(value.quantity, `${field}.quantity`, errors, {
      minimum: 0,
    })
  ) {
    valid = false
  }

  for (const metric of METRIC_FIELDS) {
    if (
      !validateFiniteNumber(value[metric], `${field}.${metric}`, errors)
    ) {
      valid = false
    }
  }

  return valid
}

function validateInputs(value, field, errors) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  let valid = true

  if (!validateRequiredString(value.productId, `${field}.productId`, errors)) {
    valid = false
  }

  if (
    !validateFiniteNumber(value.currentPrice, `${field}.currentPrice`, errors, {
      minimum: 0,
      exclusiveMinimum: true,
    })
  ) {
    valid = false
  }

  if (
    !validateFiniteNumber(value.unitCost, `${field}.unitCost`, errors, {
      minimum: 0,
    })
  ) {
    valid = false
  }

  if (
    !validateFiniteNumber(value.currentQuantity, `${field}.currentQuantity`, errors, {
      minimum: 0,
    })
  ) {
    valid = false
  }

  if (!validateFiniteNumber(value.priceElasticity, `${field}.priceElasticity`, errors)) {
    valid = false
  } else if (!isSupportedPriceElasticity(value.priceElasticity)) {
    addError(
      errors,
      `${field}.priceElasticity`,
      'invalid_elasticity',
      `${field}.priceElasticity must be a finite negative number.`,
    )
    valid = false
  }

  if (
    !validateFiniteNumber(value.proposedPrice, `${field}.proposedPrice`, errors, {
      minimum: 0,
      exclusiveMinimum: true,
    })
  ) {
    valid = false
  }

  return valid
}

function validateBaseline(value, field, errors) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  let valid = true

  if (
    !validateFiniteNumber(value.monthlyUnits, `${field}.monthlyUnits`, errors, {
      minimum: 0,
    })
  ) {
    valid = false
  }

  if (
    !validateEnum(
      value.source,
      `${field}.source`,
      SCENARIO_BASELINE_SOURCES,
      errors,
    )
  ) {
    valid = false
  }

  if (
    !validateEnum(
      value.confidence,
      `${field}.confidence`,
      SCENARIO_BASELINE_CONFIDENCES,
      errors,
    )
  ) {
    valid = false
  }

  if (
    !validateEnum(
      value.unitsBasis,
      `${field}.unitsBasis`,
      SCENARIO_BASELINE_UNITS_BASES,
      errors,
    )
  ) {
    valid = false
  }

  if (!Array.isArray(value.warnings)) {
    addError(
      errors,
      `${field}.warnings`,
      'invalid_type',
      `${field}.warnings must be an array.`,
    )
    valid = false
  } else {
    value.warnings.forEach((warning, index) => {
      const warningField = `${field}.warnings[${index}]`

      if (!isPlainObject(warning)) {
        addError(
          errors,
          warningField,
          'invalid_type',
          `${warningField} must be an object.`,
        )
        valid = false
        return
      }

      if (!validateRequiredString(warning.code, `${warningField}.code`, errors)) {
        valid = false
      }

      if (warning.recordIds !== undefined) {
        if (
          !validateArrayOfStrings(
            warning.recordIds,
            `${warningField}.recordIds`,
            errors,
          )
        ) {
          valid = false
        }
      }
    })
  }

  if (value.coverage !== undefined && !isPlainObject(value.coverage)) {
    addError(
      errors,
      `${field}.coverage`,
      'invalid_type',
      `${field}.coverage must be an object when provided.`,
    )
    valid = false
  }

  if (value.totals !== undefined && !isPlainObject(value.totals)) {
    addError(
      errors,
      `${field}.totals`,
      'invalid_type',
      `${field}.totals must be an object when provided.`,
    )
    valid = false
  }

  return valid
}

function validateResult(value, errors) {
  if (!isPlainObject(value)) {
    addError(errors, 'result', 'invalid_type', 'result must be an object.')
    return false
  }

  let valid = true

  // Reuse the engine contract's result validation for changes, directions,
  // assumptions shape, and warnings. The historical engine identity is stored
  // at the top level and validated separately.
  const contractResult = validateSimulationResult({
    ...value,
    engine: { id: 'scenario-run', version: '1' },
  })

  for (const error of contractResult.errors) {
    errors.push({
      ...error,
      field: error.field ? `result.${error.field}` : 'result',
    })
    valid = false
  }

  if (!validateMetricSet(value.current, 'result.current', errors)) {
    valid = false
  }

  if (!validateMetricSet(value.proposed, 'result.proposed', errors)) {
    valid = false
  }

  if (isPlainObject(value.changes)) {
    for (const metric of CHANGE_FIELDS) {
      if (!isPlainObject(value.changes[metric])) {
        addError(
          errors,
          `result.changes.${metric}`,
          'invalid_type',
          `result.changes.${metric} must be an object.`,
        )
        valid = false
      }
    }
  }

  if (isPlainObject(value.assumptions)) {
    const assumptions = value.assumptions

    if (
      !validateFiniteNumber(
        assumptions.priceElasticity,
        'result.assumptions.priceElasticity',
        errors,
      )
    ) {
      valid = false
    } else if (!isSupportedPriceElasticity(assumptions.priceElasticity)) {
      addError(
        errors,
        'result.assumptions.priceElasticity',
        'invalid_elasticity',
        'result.assumptions.priceElasticity must be a finite negative number.',
      )
      valid = false
    }

    if (assumptions.unitCostConstant !== true) {
      addError(
        errors,
        'result.assumptions.unitCostConstant',
        'invalid_value',
        'result.assumptions.unitCostConstant must be true.',
      )
      valid = false
    }

    if (
      !validateFiniteNumber(
        assumptions.priceRatio,
        'result.assumptions.priceRatio',
        errors,
        { minimum: 0, exclusiveMinimum: true },
      )
    ) {
      valid = false
    }
  }

  return valid
}

/**
 * Validates a persisted pricing scenario. The entity stores a frozen historical
 * snapshot: changing the product, sales history, or elasticity later must not
 * change a saved scenario.
 */
export function validateScenarioRun(value) {
  if (!isPlainObject(value)) {
    return createValidationResult([
      {
        field: 'scenarioRun',
        code: 'invalid_type',
        message: 'Scenario run must be an object.',
      },
    ])
  }

  const errors = []

  validateRequiredString(value.id, 'id', errors)
  validateRequiredString(value.businessId, 'businessId', errors)
  validateRequiredString(value.productId, 'productId', errors)
  validateRequiredString(value.name, 'name', errors)

  if (value.description !== undefined && typeof value.description !== 'string') {
    addError(
      errors,
      'description',
      'invalid_type',
      'description must be a string when provided.',
    )
  }

  validateSource(value.source, 'source', errors)
  validateEngineRef(value.engine, 'engine', errors)
  validateCurrency(value.currency, 'currency', errors)
  validateIsoDateTime(value.createdAt, 'createdAt', errors)
  validateIsoDateTime(value.updatedAt, 'updatedAt', errors)
  validateSchemaVersion(value.schemaVersion, 'schemaVersion', errors)

  if (isPlainObject(value.productSnapshot)) {
    validateRequiredString(value.productSnapshot.id, 'productSnapshot.id', errors)
    validateOptionalString(value.productSnapshot.sku, 'productSnapshot.sku', errors)
    validateLocalizedText(value.productSnapshot.name, 'productSnapshot.name', errors)

    if (value.productSnapshot.category !== undefined) {
      validateLocalizedText(
        value.productSnapshot.category,
        'productSnapshot.category',
        errors,
        { required: false },
      )
    }

    if (
      typeof value.productId === 'string' &&
      value.productSnapshot.id !== value.productId
    ) {
      addError(
        errors,
        'productSnapshot.id',
        'business_mismatch',
        'productSnapshot.id must match productId.',
      )
    }
  } else {
    addError(
      errors,
      'productSnapshot',
      'invalid_type',
      'productSnapshot must be an object.',
    )
  }

  const inputsValid = validateInputs(value.inputs, 'inputs', errors)

  if (
    isPlainObject(value.inputs) &&
    typeof value.productId === 'string' &&
    value.inputs.productId !== value.productId
  ) {
    addError(
      errors,
      'inputs.productId',
      'business_mismatch',
      'inputs.productId must match productId.',
    )
  }

  validateBaseline(value.baseline, 'baseline', errors)

  if (
    isPlainObject(value.baseline) &&
    isPlainObject(value.inputs) &&
    Number.isFinite(value.baseline.monthlyUnits) &&
    Number.isFinite(value.inputs.currentQuantity) &&
    value.baseline.monthlyUnits !== value.inputs.currentQuantity
  ) {
    addError(
      errors,
      'baseline.monthlyUnits',
      'invalid_value',
      'baseline.monthlyUnits must match inputs.currentQuantity.',
    )
  }

  const resultValid = validateResult(value.result, errors)

  if (inputsValid && resultValid) {
    const consistency = validatePricingResultConsistency(
      value.result,
      value.inputs,
    )

    for (const error of consistency.errors) {
      errors.push({
        ...error,
        field:
          error.field && error.field !== 'result'
            ? `result.${error.field}`
            : 'result',
      })
    }
  }

  return createValidationResult(errors)
}

export function assertScenarioRun(value) {
  assertValidEntity(validateScenarioRun(value), 'Scenario run')
  return value
}

function cloneValue(value) {
  if (Array.isArray(value)) {
    return value.map(cloneValue)
  }

  if (isPlainObject(value)) {
    const copy = {}

    for (const [key, nestedValue] of Object.entries(value)) {
      copy[key] = cloneValue(nestedValue)
    }

    return copy
  }

  return value
}

export function deepFreeze(value) {
  if (Array.isArray(value) || isPlainObject(value)) {
    Object.freeze(value)

    for (const nestedValue of Object.values(value)) {
      deepFreeze(nestedValue)
    }
  }

  return value
}

/**
 * Copies a ScenarioRun deeply and freezes every nested snapshot. The store uses
 * this so callers cannot mutate history after a scenario is saved.
 */
export function cloneAndFreezeScenarioRun(value) {
  return deepFreeze(cloneValue(value))
}
