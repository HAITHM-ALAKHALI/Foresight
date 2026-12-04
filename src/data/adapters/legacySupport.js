import { translate } from '../../i18n/index.js'
import { isPlainObject } from '../../domain/validation.js'

// The static demo data does not carry timestamps. A fixed sentinel keeps
// adapter output deterministic until real import timestamps exist.
export const LEGACY_DATA_TIMESTAMP = '2024-01-01T00:00:00.000Z'

export const LEGACY_REFERENCE_PERIOD = Object.freeze({
  start: '2024-01-01',
  end: '2024-01-31',
  granularity: 'month',
})

export function legacyLocalizedText(key, fallback) {
  return {
    en: fallback,
    ar: translate('ar', key, {}, fallback),
  }
}

export function assertLegacyRecord(value, label) {
  if (!isPlainObject(value)) {
    throw new TypeError(`${label} must be an object.`)
  }

  return value
}

export function copyPeriod(period = LEGACY_REFERENCE_PERIOD) {
  if (!isPlainObject(period)) {
    throw new TypeError('Sales period must be an object.')
  }

  return {
    start: period.start,
    end: period.end,
    granularity: period.granularity,
  }
}
