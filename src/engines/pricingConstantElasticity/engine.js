import { isPlainObject } from '../../domain/validation.js'
import { simulatePriceChange } from '../../features/simulation/domain/simulatePriceChange.js'

export const PRICING_ENGINE_ID = 'pricing.constant-elasticity'
export const PRICING_ENGINE_VERSION = '1.0.0'
export const PRICING_ENGINE_SCOPE_TYPES = Object.freeze(['product'])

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

export const pricingConstantElasticityEngine = Object.freeze({
  id: PRICING_ENGINE_ID,
  version: PRICING_ENGINE_VERSION,
  supportedScopeTypes: PRICING_ENGINE_SCOPE_TYPES,
  validate: validatePricingInputs,
  run: runPricingSimulation,
})
