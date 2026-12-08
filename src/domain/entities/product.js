import { PRODUCT_SCOPES, PRODUCT_STATUSES } from '../constants.js'

/**
 * @typedef {Object} Money
 * @property {number} amount
 * @property {string} currency
 */

/**
 * @typedef {Object} ProductSource
 * @property {'seed'|'manual'|'import'} kind
 * @property {string} [importBatchId]
 */

/**
 * @typedef {Object} Product
 * @property {string} id
 * @property {string|null} businessId
 * @property {'business'|'benchmark'} scope
 * @property {string} sku
 * @property {{en: string, ar?: string}} name
 * @property {{en: string, ar?: string}} [category]
 * @property {{en: string, ar?: string}} [description]
 * @property {'active'|'archived'} status
 * @property {Money} price
 * @property {Money} unitCost
 * @property {Money} [suggestedPrice]
 * @property {number} [priceElasticity]
 * @property {{tone?: string, monogram?: string}} [visual]
 * @property {ProductSource} source
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {number} schemaVersion
 */

import {
  addError,
  assertValidEntity,
  createValidationResult,
  isPlainObject,
  validateEnum,
  validateFiniteNumber,
  validateIsoDateTime,
  validateLocalizedText,
  validateMoney,
  validateOptionalString,
  validateRequiredString,
  validateSchemaVersion,
} from '../validation.js'

function validateVisual(value, field, errors) {
  if (value === undefined) {
    return true
  }

  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  let valid = true

  if (!validateOptionalString(value.tone, `${field}.tone`, errors)) {
    valid = false
  }

  if (!validateOptionalString(value.monogram, `${field}.monogram`, errors)) {
    valid = false
  }

  return valid
}

function validateSource(value, field, errors) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  let valid = validateEnum(value.kind, `${field}.kind`, ['seed', 'manual', 'import'], errors)

  if (value.kind === 'import') {
    if (!validateRequiredString(value.importBatchId, `${field}.importBatchId`, errors)) {
      valid = false
    }
  } else if (!validateOptionalString(value.importBatchId, `${field}.importBatchId`, errors)) {
    valid = false
  }

  return valid
}

export function validateProduct(value) {
  if (!isPlainObject(value)) {
    return createValidationResult([
      {
        field: 'product',
        code: 'invalid_type',
        message: 'Product must be an object.',
      },
    ])
  }

  const errors = []

  validateRequiredString(value.id, 'id', errors)
  validateEnum(value.scope, 'scope', PRODUCT_SCOPES, errors)

  if (value.scope === 'business') {
    validateRequiredString(value.businessId, 'businessId', errors)
  } else if (value.scope === 'benchmark' && value.businessId !== null) {
    addError(
      errors,
      'businessId',
      'invalid_value',
      'businessId must be null for benchmark products.',
    )
  }

  validateRequiredString(value.sku, 'sku', errors)
  validateLocalizedText(value.name, 'name', errors)

  if (value.category !== undefined) {
    validateLocalizedText(value.category, 'category', errors)
  }

  if (value.description !== undefined) {
    validateLocalizedText(value.description, 'description', errors)
  }

  validateEnum(value.status, 'status', PRODUCT_STATUSES, errors)
  validateMoney(value.price, 'price', errors, {
    minimum: 0,
    exclusiveMinimum: true,
  })
  validateMoney(value.unitCost, 'unitCost', errors, { minimum: 0 })

  if (value.suggestedPrice !== undefined) {
    validateMoney(value.suggestedPrice, 'suggestedPrice', errors, {
      minimum: 0,
      exclusiveMinimum: true,
    })
  }

  if (value.priceElasticity !== undefined) {
    // Stored records keep the historical finite-number rule so existing
    // workspaces still load. New form/import input is restricted to negative
    // values in the management layer, and the simulator rejects non-negative
    // values rather than silently rewriting stored data.
    validateFiniteNumber(value.priceElasticity, 'priceElasticity', errors)
  }

  validateVisual(value.visual, 'visual', errors)
  validateSource(value.source, 'source', errors)
  validateIsoDateTime(value.createdAt, 'createdAt', errors)
  validateIsoDateTime(value.updatedAt, 'updatedAt', errors)
  validateSchemaVersion(value.schemaVersion, 'schemaVersion', errors)

  return createValidationResult(errors)
}

export function assertProduct(value) {
  assertValidEntity(validateProduct(value), 'Product')
  return value
}
