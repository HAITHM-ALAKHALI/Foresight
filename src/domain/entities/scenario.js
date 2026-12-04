import { SCENARIO_SCOPE_TYPES, SCENARIO_STATUSES } from '../constants.js'

/**
 * @typedef {Object} ScenarioEngineRef
 * @property {string} id
 * @property {string} version
 */

/**
 * @typedef {Object} ScenarioScope
 * @property {'product'|'portfolio'|'business'} type
 * @property {string[]} [productIds]
 * @property {string[]} [salesRecordIds]
 */

/**
 * @typedef {Object} Scenario
 * @property {string} id
 * @property {string} businessId
 * @property {string} name
 * @property {string} [description]
 * @property {ScenarioEngineRef} engine
 * @property {ScenarioScope} scope
 * @property {Object<string, unknown>} inputs
 * @property {string} currency
 * @property {'draft'|'saved'|'archived'} status
 * @property {string[]} [tags]
 * @property {string} [parentScenarioId]
 * @property {string} [createdBy]
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {number} schemaVersion
 */

import {
  addError,
  assertValidEntity,
  createValidationResult,
  isPlainObject,
  validateArrayOfStrings,
  validateCurrency,
  validateEnum,
  validateIsoDateTime,
  validateOptionalString,
  validateRequiredString,
  validateSchemaVersion,
} from '../validation.js'

function validateEngine(value, field, errors) {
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

  return valid
}

function validateScope(value, field, errors) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  let valid = validateEnum(value.type, `${field}.type`, SCENARIO_SCOPE_TYPES, errors)

  if (value.productIds !== undefined) {
    const minimum = value.type === 'product' || value.type === 'portfolio' ? 1 : 0
    if (!validateArrayOfStrings(value.productIds, `${field}.productIds`, errors, {
      minLength: minimum,
    })) {
      valid = false
    }
  } else if (value.type === 'product' || value.type === 'portfolio') {
    addError(
      errors,
      `${field}.productIds`,
      'required',
      `${field}.productIds is required for ${value.type} scenarios.`,
    )
    valid = false
  }

  return valid
}

function validateInputs(value, field, errors) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  return true
}

export function validateScenario(value) {
  if (!isPlainObject(value)) {
    return createValidationResult([
      {
        field: 'scenario',
        code: 'invalid_type',
        message: 'Scenario must be an object.',
      },
    ])
  }

  const errors = []

  validateRequiredString(value.id, 'id', errors)
  validateRequiredString(value.businessId, 'businessId', errors)
  validateRequiredString(value.name, 'name', errors)
  validateOptionalString(value.description, 'description', errors)
  validateEngine(value.engine, 'engine', errors)
  validateScope(value.scope, 'scope', errors)
  validateInputs(value.inputs, 'inputs', errors)

  validateCurrency(value.currency, 'currency', errors)
  validateEnum(value.status, 'status', SCENARIO_STATUSES, errors)

  if (value.tags !== undefined) {
    validateArrayOfStrings(value.tags, 'tags', errors)
  }

  validateOptionalString(value.parentScenarioId, 'parentScenarioId', errors)
  validateOptionalString(value.createdBy, 'createdBy', errors)

  validateIsoDateTime(value.createdAt, 'createdAt', errors)
  validateIsoDateTime(value.updatedAt, 'updatedAt', errors)
  validateSchemaVersion(value.schemaVersion, 'schemaVersion', errors)

  return createValidationResult(errors)
}

export function assertScenario(value) {
  assertValidEntity(validateScenario(value), 'Scenario')
  return value
}
