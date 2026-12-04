import { SALES_GRANULARITIES, SALES_SOURCES } from '../constants.js'

/**
 * @typedef {Object} SalesPeriod
 * @property {string} start
 * @property {string} end
 * @property {'day'|'week'|'month'} granularity
 */

/**
 * @typedef {Object} SalesSource
 * @property {'seed'|'manual'|'csv'|'excel'|'pos'} kind
 * @property {string} [importBatchId]
 */

/**
 * @typedef {Object} SalesRecord
 * @property {string} id
 * @property {string} businessId
 * @property {string} productId
 * @property {SalesPeriod} period
 * @property {number} unitsSold
 * @property {number} [returnsUnits]
 * @property {{amount: number, currency: string}} [recordedRevenue]
 * @property {{amount: number, currency: string}} [discounts]
 * @property {string} currency
 * @property {SalesSource} source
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
  validateIsoDate,
  validateIsoDateTime,
  validateMoney,
  validateRequiredString,
  validateSchemaVersion,
} from '../validation.js'

function validatePeriod(value, field, errors) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  let valid = true

  if (!validateIsoDate(value.start, `${field}.start`, errors)) {
    valid = false
  }

  if (!validateIsoDate(value.end, `${field}.end`, errors)) {
    valid = false
  }

  if (!validateEnum(value.granularity, `${field}.granularity`, SALES_GRANULARITIES, errors)) {
    valid = false
  }

  if (
    valid &&
    Date.parse(value.start) > Date.parse(value.end)
  ) {
    addError(
      errors,
      field,
      'out_of_range',
      `${field}.start must not be after ${field}.end.`,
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

  let valid = validateEnum(value.kind, `${field}.kind`, SALES_SOURCES, errors)

  if (value.kind === 'csv' || value.kind === 'excel') {
    if (!validateRequiredString(value.importBatchId, `${field}.importBatchId`, errors)) {
      valid = false
    }
  } else if (value.importBatchId !== undefined) {
    if (!validateRequiredString(value.importBatchId, `${field}.importBatchId`, errors)) {
      valid = false
    }
  }

  return valid
}

export function validateSalesRecord(value) {
  if (!isPlainObject(value)) {
    return createValidationResult([
      {
        field: 'salesRecord',
        code: 'invalid_type',
        message: 'SalesRecord must be an object.',
      },
    ])
  }

  const errors = []

  validateRequiredString(value.id, 'id', errors)
  validateRequiredString(value.businessId, 'businessId', errors)
  validateRequiredString(value.productId, 'productId', errors)
  validatePeriod(value.period, 'period', errors)
  validateFiniteNumber(value.unitsSold, 'unitsSold', errors, { minimum: 0 })

  if (value.returnsUnits !== undefined) {
    validateFiniteNumber(value.returnsUnits, 'returnsUnits', errors, { minimum: 0 })
  }

  if (value.recordedRevenue !== undefined) {
    validateMoney(value.recordedRevenue, 'recordedRevenue', errors, { minimum: 0 })
    if (
      isPlainObject(value.recordedRevenue) &&
      typeof value.recordedRevenue.currency === 'string' &&
      value.recordedRevenue.currency !== value.currency
    ) {
      addError(
        errors,
        'recordedRevenue.currency',
        'invalid_value',
        'recordedRevenue.currency must match the sales record currency.',
      )
    }
  }

  if (value.discounts !== undefined) {
    validateMoney(value.discounts, 'discounts', errors, { minimum: 0 })
    if (
      isPlainObject(value.discounts) &&
      typeof value.discounts.currency === 'string' &&
      value.discounts.currency !== value.currency
    ) {
      addError(
        errors,
        'discounts.currency',
        'invalid_value',
        'discounts.currency must match the sales record currency.',
      )
    }
  }

  if (typeof value.currency !== 'string' || !/^[A-Z]{3}$/.test(value.currency)) {
    addError(
      errors,
      'currency',
      'invalid_format',
      'currency must be a three-letter uppercase ISO 4217 currency code.',
    )
  }

  validateSource(value.source, 'source', errors)
  validateIsoDateTime(value.createdAt, 'createdAt', errors)
  validateIsoDateTime(value.updatedAt, 'updatedAt', errors)
  validateSchemaVersion(value.schemaVersion, 'schemaVersion', errors)

  return createValidationResult(errors)
}

export function assertSalesRecord(value) {
  assertValidEntity(validateSalesRecord(value), 'SalesRecord')
  return value
}
