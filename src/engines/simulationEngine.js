import {
  addError,
  createValidationResult,
  isPlainObject,
  validateArrayOfStrings,
  validateEnum,
  validateFiniteNumber,
  validateRequiredString,
} from '../domain/validation.js'

/**
 * @typedef {Object} SimulationMetricChange
 * @property {number} difference
 * @property {number} percentChange
 * @property {'increase'|'decrease'|'unchanged'} direction
 */

/**
 * @typedef {Object} SimulationResult
 * @property {{id: string, version: string}} engine
 * @property {Object<string, number|string>} current
 * @property {Object<string, number|string>} proposed
 * @property {Object<string, SimulationMetricChange>} changes
 * @property {Object<string, unknown>} assumptions
 * @property {string[]} warnings
 */

/**
 * @typedef {Object} SimulationValidationError
 * @property {string} [field]
 * @property {string} code
 * @property {string} message
 */

/**
 * @typedef {Object} SimulationValidationResult
 * @property {boolean} valid
 * @property {SimulationValidationError[]} errors
 */

/**
 * @typedef {Object} SimulationEngine
 * @property {string} id
 * @property {string} version
 * @property {string[]} [supportedScopeTypes]
 * @property {(inputs: Object<string, unknown>, context?: Object<string, unknown>) => SimulationValidationResult} validate
 * @property {(inputs: Object<string, unknown>, context?: Object<string, unknown>) => SimulationResult} run
 */


export const ENGINE_CONTRACT_VERSION = 1
export const SIMULATION_DIRECTIONS = Object.freeze([
  'increase',
  'decrease',
  'unchanged',
])

export class SimulationContractError extends Error {
  constructor(message, details = []) {
    super(message)
    this.name = 'SimulationContractError'
    this.code = 'SIMULATION_CONTRACT'
    this.details = details
  }
}

export class SimulationInputError extends Error {
  constructor(message, details = []) {
    super(message)
    this.name = 'SimulationInputError'
    this.code = 'SIMULATION_INPUT_INVALID'
    this.details = details
  }
}

export function validateSimulationEngine(engine) {
  if (!isPlainObject(engine)) {
    return createValidationResult([
      {
        field: 'engine',
        code: 'invalid_type',
        message: 'Engine must be an object.',
      },
    ])
  }

  const errors = []

  validateRequiredString(engine.id, 'engine.id', errors)
  validateRequiredString(engine.version, 'engine.version', errors)

  if (typeof engine.validate !== 'function') {
    addError(
      errors,
      'engine.validate',
      'invalid_type',
      'engine.validate must be a function.',
    )
  }

  if (typeof engine.run !== 'function') {
    addError(errors, 'engine.run', 'invalid_type', 'engine.run must be a function.')
  }

  if (engine.supportedScopeTypes !== undefined) {
    validateArrayOfStrings(
      engine.supportedScopeTypes,
      'engine.supportedScopeTypes',
      errors,
    )
  }

  return createValidationResult(errors)
}

export function assertSimulationEngine(engine) {
  const result = validateSimulationEngine(engine)

  if (!result.valid) {
    throw new SimulationContractError(
      'Invalid simulation engine contract.',
      result.errors,
    )
  }

  return engine
}

export function validateSimulationResult(result) {
  if (!isPlainObject(result)) {
    return createValidationResult([
      {
        field: 'result',
        code: 'invalid_type',
        message: 'Simulation result must be an object.',
      },
    ])
  }

  const errors = []

  if (!isPlainObject(result.engine)) {
    addError(errors, 'engine', 'invalid_type', 'engine must be an object.')
  } else {
    validateRequiredString(result.engine.id, 'engine.id', errors)
    validateRequiredString(result.engine.version, 'engine.version', errors)
  }

  if (!isPlainObject(result.current)) {
    addError(errors, 'current', 'invalid_type', 'current must be an object.')
  }

  if (!isPlainObject(result.proposed)) {
    addError(errors, 'proposed', 'invalid_type', 'proposed must be an object.')
  }

  if (!isPlainObject(result.changes)) {
    addError(errors, 'changes', 'invalid_type', 'changes must be an object.')
  } else {
    for (const [metricKey, change] of Object.entries(result.changes)) {
      const field = `changes.${metricKey}`

      if (!isPlainObject(change)) {
        addError(errors, field, 'invalid_type', `${field} must be an object.`)
        continue
      }

      validateFiniteNumber(change.difference, `${field}.difference`, errors)
      validateFiniteNumber(change.percentChange, `${field}.percentChange`, errors)
      validateEnum(change.direction, `${field}.direction`, SIMULATION_DIRECTIONS, errors)
    }
  }

  if (!isPlainObject(result.assumptions)) {
    addError(errors, 'assumptions', 'invalid_type', 'assumptions must be an object.')
  }

  if (!Array.isArray(result.warnings)) {
    addError(errors, 'warnings', 'invalid_type', 'warnings must be an array.')
  } else {
    result.warnings.forEach((warning, index) => {
      if (typeof warning !== 'string') {
        addError(
          errors,
          `warnings[${index}]`,
          'invalid_type',
          `warnings[${index}] must be a string.`,
        )
      }
    })
  }

  return createValidationResult(errors)
}

export function assertSimulationResult(result) {
  const validation = validateSimulationResult(result)

  if (!validation.valid) {
    throw new SimulationContractError(
      'Invalid simulation result contract.',
      validation.errors,
    )
  }

  return result
}

export function validateEngineInput(engine, inputs, context) {
  assertSimulationEngine(engine)

  let result

  try {
    result = engine.validate(inputs, context)
  } catch (error) {
    return createValidationResult([
      {
        field: 'inputs',
        code: 'validator_error',
        message:
          error instanceof Error ? error.message : 'Engine input validation failed.',
      },
    ])
  }

  if (
    !isPlainObject(result) ||
    typeof result.valid !== 'boolean' ||
    !Array.isArray(result.errors)
  ) {
    return createValidationResult([
      {
        field: 'validation',
        code: 'invalid_contract',
        message:
          'engine.validate must return an object with valid and errors properties.',
      },
    ])
  }

  return result
}

export function runSimulationEngine(engine, inputs, context) {
  assertSimulationEngine(engine)

  const validation = validateEngineInput(engine, inputs, context)

  if (!validation.valid) {
    throw new SimulationInputError(
      'Simulation inputs are invalid.',
      validation.errors,
    )
  }

  const result = engine.run(inputs, context)
  assertSimulationResult(result)

  if (result.engine.id !== engine.id || result.engine.version !== engine.version) {
    throw new SimulationContractError(
      'Simulation result engine identity must match the executed engine.',
      [
        {
          field: 'engine',
          code: 'identity_mismatch',
          message: 'Result engine id/version does not match the executed engine.',
        },
      ],
    )
  }

  return result
}
