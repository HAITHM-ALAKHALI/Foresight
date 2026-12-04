import { BUSINESS_STATUSES, SUPPORTED_LOCALES } from '../constants.js'

/**
 * @typedef {Object} LocalizedText
 * @property {string} en
 * @property {string} [ar]
 */

/**
 * @typedef {Object} BusinessLocation
 * @property {string} [label]
 * @property {string} [city]
 * @property {string} [region]
 * @property {string} [country]
 * @property {string} [address]
 */

/**
 * @typedef {Object} BusinessProfile
 * @property {string} [legalName]
 * @property {LocalizedText} [description]
 * @property {BusinessLocation} [location]
 * @property {string} [ownerName]
 */

/**
 * @typedef {Object} BusinessSettings
 * @property {number} [fiscalYearStartMonth]
 * @property {'day'|'week'|'month'} [defaultSalesGranularity]
 */

/**
 * @typedef {Object} Business
 * @property {string} id
 * @property {string} [workspaceId]
 * @property {string} slug
 * @property {LocalizedText} name
 * @property {string} type
 * @property {'active'|'archived'} status
 * @property {string} baseCurrency
 * @property {'en'|'ar'} defaultLocale
 * @property {string} timezone
 * @property {BusinessProfile} profile
 * @property {BusinessSettings} settings
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {number} schemaVersion
 */

import {
  addError,
  assertValidEntity,
  createValidationResult,
  isPlainObject,
  validateCurrency,
  validateEnum,
  validateIsoDateTime,
  validateLocalizedText,
  validateOptionalString,
  validateRequiredString,
  validateSchemaVersion,
} from '../validation.js'

function validateLocation(value, field, errors) {
  if (value === undefined) {
    return true
  }

  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  const fields = ['label', 'city', 'region', 'country', 'address']
  let valid = true

  for (const key of fields) {
    if (!validateOptionalString(value[key], `${field}.${key}`, errors)) {
      valid = false
    }
  }

  return valid
}

function validateProfile(value, field, errors) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  let valid = true

  if (!validateOptionalString(value.legalName, `${field}.legalName`, errors)) {
    valid = false
  }

  if (value.description !== undefined) {
    if (!validateLocalizedText(value.description, `${field}.description`, errors)) {
      valid = false
    }
  }

  if (!validateLocation(value.location, `${field}.location`, errors)) {
    valid = false
  }

  if (!validateOptionalString(value.ownerName, `${field}.ownerName`, errors)) {
    valid = false
  }

  return valid
}

function validateSettings(value, field, errors) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an object.`)
    return false
  }

  let valid = true

  if (value.fiscalYearStartMonth !== undefined) {
    if (
      !Number.isInteger(value.fiscalYearStartMonth) ||
      value.fiscalYearStartMonth < 1 ||
      value.fiscalYearStartMonth > 12
    ) {
      addError(
        errors,
        `${field}.fiscalYearStartMonth`,
        'out_of_range',
        `${field}.fiscalYearStartMonth must be an integer from 1 to 12.`,
      )
      valid = false
    }
  }

  if (value.defaultSalesGranularity !== undefined) {
    if (
      !validateEnum(
        value.defaultSalesGranularity,
        `${field}.defaultSalesGranularity`,
        ['day', 'week', 'month'],
        errors,
      )
    ) {
      valid = false
    }
  }

  return valid
}

export function validateBusiness(value) {
  if (!isPlainObject(value)) {
    return createValidationResult([
      {
        field: 'business',
        code: 'invalid_type',
        message: 'Business must be an object.',
      },
    ])
  }

  const errors = []

  validateRequiredString(value.id, 'id', errors)
  validateOptionalString(value.workspaceId, 'workspaceId', errors)
  validateRequiredString(value.slug, 'slug', errors)
  validateLocalizedText(value.name, 'name', errors)
  validateRequiredString(value.type, 'type', errors)
  validateEnum(value.status, 'status', BUSINESS_STATUSES, errors)
  validateCurrency(value.baseCurrency, 'baseCurrency', errors)
  validateEnum(value.defaultLocale, 'defaultLocale', SUPPORTED_LOCALES, errors)
  validateRequiredString(value.timezone, 'timezone', errors)
  validateProfile(value.profile, 'profile', errors)
  validateSettings(value.settings, 'settings', errors)
  validateIsoDateTime(value.createdAt, 'createdAt', errors)
  validateIsoDateTime(value.updatedAt, 'updatedAt', errors)
  validateSchemaVersion(value.schemaVersion, 'schemaVersion', errors)

  return createValidationResult(errors)
}

export function assertBusiness(value) {
  assertValidEntity(validateBusiness(value), 'Business')
  return value
}
