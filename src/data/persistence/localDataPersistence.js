import { isPlainObject } from '../../domain/validation.js'
import { migrateUserData } from './migrations.js'

// Bump this whenever the stored user-data shape changes. Seed data never moves
// into storage, so this version only describes user-created records.
export const WORKSPACE_DATA_SCHEMA_VERSION = 2
export const WORKSPACE_DATA_STORAGE_KEY = 'foresight.workspace-data'

export function createEmptyUserData() {
  return {
    businesses: [],
    products: [],
    salesRecords: [],
    scenarios: [],
  }
}

function copyArray(value) {
  return Array.isArray(value) ? value.slice() : null
}

/**
 * Returns a storage implementation only when it can be written to. Private
 * browsing modes and embedded browsers can expose localStorage but reject
 * every write, so an explicit probe is safer than a feature check.
 */
export function getBrowserStorage() {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const storage = window.localStorage
    const probeKey = '__foresight_storage_probe__'
    storage.setItem(probeKey, '1')
    storage.removeItem(probeKey)
    return storage
  } catch {
    return null
  }
}

function parseStoredValue(rawValue) {
  let parsed

  try {
    parsed = JSON.parse(rawValue)
  } catch {
    return {
      ok: false,
      code: 'corrupt_json',
      message: 'Saved workspace data is not valid JSON.',
    }
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      code: 'invalid_shape',
      message: 'Saved workspace data must be an object.',
    }
  }

  if (!Number.isInteger(parsed.schemaVersion)) {
    return {
      ok: false,
      code: 'missing_schema_version',
      message: 'Saved workspace data is missing a schema version.',
    }
  }

  if (parsed.schemaVersion > WORKSPACE_DATA_SCHEMA_VERSION) {
    return {
      ok: false,
      code: 'incompatible_version',
      message:
        'Saved workspace data was written by a newer version of FORESIGHT.',
    }
  }

  if (parsed.schemaVersion < WORKSPACE_DATA_SCHEMA_VERSION) {
    const migrated = migrateUserData(parsed)

    if (
      !isPlainObject(migrated) ||
      migrated.schemaVersion !== WORKSPACE_DATA_SCHEMA_VERSION
    ) {
      return {
        ok: false,
        code: 'unsupported_version',
        message: 'Saved workspace data uses an unsupported schema version.',
      }
    }

    parsed = migrated
  }

  const businesses = copyArray(parsed.businesses)
  const products = copyArray(parsed.products)
  const salesRecords = copyArray(parsed.salesRecords)
  const scenarios =
    parsed.scenarios === undefined ? [] : copyArray(parsed.scenarios)

  if (!businesses || !products || !salesRecords || !scenarios) {
    return {
      ok: false,
      code: 'invalid_shape',
      message:
        'Saved workspace data must contain businesses, products, sales records, and scenarios arrays.',
    }
  }

  return {
    ok: true,
    data: { businesses, products, salesRecords, scenarios },
    savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null,
  }
}

/**
 * Reads only user-created records. A missing storage implementation is reported
 * separately so the app can keep working in memory without overwriting
 * anything. Corrupted data is never treated as empty silently.
 */
export function readPersistedUserData(
  storage,
  storageKey = WORKSPACE_DATA_STORAGE_KEY,
) {
  if (!storage) {
    return {
      available: false,
      ok: false,
      code: 'unavailable',
      message: 'Local storage is not available in this environment.',
      data: createEmptyUserData(),
    }
  }

  let rawValue

  try {
    rawValue = storage.getItem(storageKey)
  } catch {
    return {
      available: true,
      ok: false,
      code: 'read_failed',
      message: 'Saved workspace data could not be read from local storage.',
      data: createEmptyUserData(),
    }
  }

  if (rawValue === null || rawValue === undefined) {
    return {
      available: true,
      ok: true,
      isEmpty: true,
      data: createEmptyUserData(),
    }
  }

  const parsed = parseStoredValue(rawValue)

  return {
    available: true,
    ...parsed,
    rawValue,
  }
}

export function serializeUserData(userData, savedAt = new Date().toISOString()) {
  return JSON.stringify({
    schemaVersion: WORKSPACE_DATA_SCHEMA_VERSION,
    savedAt,
    businesses: userData.businesses,
    products: userData.products,
    salesRecords: userData.salesRecords,
    scenarios: userData.scenarios ?? [],
  })
}

export function writePersistedUserData(
  storage,
  storageKey,
  userData,
  savedAt = new Date().toISOString(),
) {
  if (!storage) {
    return {
      ok: false,
      code: 'unavailable',
      message: 'Local storage is not available in this environment.',
    }
  }

  try {
    storage.setItem(storageKey, serializeUserData(userData, savedAt))
    return { ok: true }
  } catch {
    return {
      ok: false,
      code: 'write_failed',
      message: 'Workspace changes could not be saved to local storage.',
    }
  }
}

export function clearPersistedUserData(
  storage,
  storageKey = WORKSPACE_DATA_STORAGE_KEY,
) {
  if (!storage) {
    return { ok: true }
  }

  try {
    storage.removeItem(storageKey)
    return { ok: true }
  } catch {
    return {
      ok: false,
      code: 'clear_failed',
      message: 'Saved workspace data could not be reset.',
    }
  }
}
