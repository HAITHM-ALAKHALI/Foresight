import { DomainValidationError } from './errors.js'

export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function createValidationResult(errors = []) {
  return {
    valid: errors.length === 0,
    errors,
  }
}

export function addError(errors, field, code, message) {
  errors.push({ field, code, message })
}

export function validateRequiredString(value, field, errors) {
  if (typeof value !== 'string' || value.trim() === '') {
    addError(errors, field, 'required', `${field} must be a non-empty string.`)
    return false
  }

  return true
}

export function validateOptionalString(value, field, errors) {
  if (value === undefined || value === null) {
    return true
  }

  if (typeof value !== 'string' || value.trim() === '') {
    addError(
      errors,
      field,
      'invalid_type',
      `${field} must be a non-empty string when provided.`,
    )
    return false
  }

  return true
}

export function validateEnum(value, field, allowedValues, errors) {
  if (!allowedValues.includes(value)) {
    addError(
      errors,
      field,
      'invalid_enum',
      `${field} must be one of: ${allowedValues.join(', ')}.`,
    )
    return false
  }

  return true
}

export function validateFiniteNumber(value, field, errors, options = {}) {
  const {
    minimum = -Infinity,
    maximum = Infinity,
    exclusiveMinimum = false,
    integer = false,
  } = options

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    addError(errors, field, 'invalid_type', `${field} must be a finite number.`)
    return false
  }

  if (integer && !Number.isInteger(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an integer.`)
    return false
  }

  if (Number.isFinite(minimum)) {
    const belowMinimum = exclusiveMinimum ? value <= minimum : value < minimum
    if (belowMinimum) {
      addError(
        errors,
        field,
        'out_of_range',
        `${field} must be ${exclusiveMinimum ? 'greater than' : 'at least'} ${minimum}.`,
      )
      return false
    }
  }

  if (Number.isFinite(maximum) && value > maximum) {
    addError(errors, field, 'out_of_range', `${field} must be at most ${maximum}.`)
    return false
  }

  return true
}

/**
 * Whether a supplied price elasticity is usable by the constant-elasticity
 * pricing model. Ordinary demand requires a finite negative coefficient:
 * positive elasticity (Giffen/Veblen behaviour) and perfectly inelastic zero
 * are not modelled by this application. A missing value is handled separately
 * by the documented default assumption.
 */
export function isSupportedPriceElasticity(value) {
  return typeof value === 'number' && Number.isFinite(value) && value < 0
}

export function validateCurrency(value, field, errors) {
  if (typeof value !== 'string' || !/^[A-Z]{3}$/.test(value)) {
    addError(
      errors,
      field,
      'invalid_format',
      `${field} must be a three-letter uppercase ISO 4217 currency code.`,
    )
    return false
  }

  return true
}

export function validateMoney(value, field, errors, options = {}) {
  if (!isPlainObject(value)) {
    addError(errors, field, 'invalid_type', `${field} must be a money object.`)
    return false
  }

  const amountValid = validateFiniteNumber(
    value.amount,
    `${field}.amount`,
    errors,
    options,
  )
  const currencyValid = validateCurrency(value.currency, `${field}.currency`, errors)

  return amountValid && currencyValid
}

export function validateLocalizedText(value, field, errors, options = {}) {
  const { required = true } = options

  if (value === undefined || value === null) {
    if (required) {
      addError(errors, field, 'required', `${field} is required.`)
      return false
    }

    return true
  }

  if (!isPlainObject(value)) {
    addError(
      errors,
      field,
      'invalid_type',
      `${field} must be a localized text object.`,
    )
    return false
  }

  const englishValid = required
    ? validateRequiredString(value.en, `${field}.en`, errors)
    : validateOptionalString(value.en, `${field}.en`, errors)

  const arabicValid = validateOptionalString(value.ar, `${field}.ar`, errors)

  return englishValid && arabicValid
}

export function validateIsoDateTime(value, field, errors) {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    addError(
      errors,
      field,
      'invalid_date',
      `${field} must be a valid ISO date-time string.`,
    )
    return false
  }

  return true
}

export function validateIsoDate(value, field, errors) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(Date.parse(value))
  ) {
    addError(errors, field, 'invalid_date', `${field} must be a YYYY-MM-DD date.`)
    return false
  }

  return true
}

export function validateArrayOfStrings(value, field, errors, options = {}) {
  const { minLength = 0 } = options

  if (!Array.isArray(value)) {
    addError(errors, field, 'invalid_type', `${field} must be an array.`)
    return false
  }

  if (value.length < minLength) {
    addError(
      errors,
      field,
      'invalid_length',
      `${field} must contain at least ${minLength} item(s).`,
    )
    return false
  }

  let valid = true
  value.forEach((item, index) => {
    if (!validateRequiredString(item, `${field}[${index}]`, errors)) {
      valid = false
    }
  })

  return valid
}

export function validateSchemaVersion(value, field, errors) {
  return validateFiniteNumber(value, field, errors, {
    minimum: 1,
    integer: true,
  })
}

export function assertValidEntity(result, entityName) {
  if (!result.valid) {
    throw new DomainValidationError(
      `Invalid ${entityName}.`,
      result.errors,
    )
  }
}
