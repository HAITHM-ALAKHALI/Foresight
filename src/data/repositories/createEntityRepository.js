import { DomainValidationError } from '../../domain/errors.js'
import { isPlainObject } from '../../domain/validation.js'

function assertRecordsArray(records, label) {
  if (!Array.isArray(records)) {
    throw new TypeError(`${label} records must be provided as an array.`)
  }
}

function addToBucket(index, key, record) {
  const bucket = index.get(key) ?? []
  bucket.push(record)
  index.set(key, bucket)
}

/**
 * Builds a small, read-only in-memory repository. Entity validation is run once
 * while the repository is created so invalid seed records fail fast instead of
 * leaking into React components.
 */
export function createEntityRepository({
  label,
  records,
  assertRecord,
  getBusinessId,
}) {
  assertRecordsArray(records, label)

  if (typeof assertRecord !== 'function') {
    throw new TypeError(`${label} repository requires an entity validator.`)
  }

  const byId = new Map()
  const byBusinessId = getBusinessId ? new Map() : null
  const snapshot = []

  for (const [index, record] of records.entries()) {
    if (!isPlainObject(record)) {
      throw new TypeError(`${label} at index ${index} must be an object.`)
    }

    assertRecord(record)

    if (byId.has(record.id)) {
      throw new DomainValidationError(
        `${label} records must have unique IDs.`,
        [
          {
            field: `[${index}].id`,
            code: 'duplicate',
            message: `Duplicate ${label} ID: ${record.id}`,
          },
        ],
      )
    }

    byId.set(record.id, record)
    snapshot.push(record)

    if (byBusinessId) {
      const businessId = getBusinessId(record)
      if (typeof businessId === 'string' && businessId !== '') {
        addToBucket(byBusinessId, businessId, record)
      }
    }
  }

  if (byBusinessId) {
    for (const [businessId, bucket] of byBusinessId) {
      byBusinessId.set(businessId, Object.freeze(bucket))
    }
  }

  const all = Object.freeze(snapshot)
  const empty = Object.freeze([])

  const repository = {
    getAll: () => all,
    getById: (id) => (typeof id === 'string' ? byId.get(id) ?? null : null),
  }

  if (byBusinessId) {
    repository.getByBusinessId = (businessId) => {
      if (typeof businessId !== 'string') {
        return empty
      }

      return byBusinessId.get(businessId) ?? empty
    }
  }

  return Object.freeze(repository)
}
