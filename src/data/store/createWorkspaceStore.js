import { assertBusiness } from '../../domain/entities/business.js'
import { assertProduct } from '../../domain/entities/product.js'
import { assertSalesRecord } from '../../domain/entities/salesRecord.js'
import {
  assertScenarioRun,
  cloneAndFreezeScenarioRun,
  deepFreeze,
} from '../../domain/entities/scenarioRun.js'
import { isPlainObject } from '../../domain/validation.js'
import {
  clearPersistedUserData,
  createEmptyUserData,
  readPersistedUserData,
  writePersistedUserData,
  WORKSPACE_DATA_STORAGE_KEY,
} from '../persistence/localDataPersistence.js'
import { createDataRepository } from '../repositories/createDataRepository.js'
import {
  seedBusinesses,
  seedProducts,
  seedSalesRecords,
} from '../seed/index.js'
import { WorkspaceStoreError } from './errors.js'

const DEFAULT_SEEDS = Object.freeze({
  businesses: seedBusinesses,
  products: seedProducts,
  salesRecords: seedSalesRecords,
})

function copyUserData(data) {
  return {
    businesses: data.businesses.slice(),
    products: data.products.slice(),
    salesRecords: data.salesRecords.slice(),
    scenarios: data.scenarios.slice(),
  }
}

function freezeUserData(data) {
  return Object.freeze({
    businesses: Object.freeze(data.businesses.slice()),
    products: Object.freeze(data.products.slice()),
    salesRecords: Object.freeze(data.salesRecords.slice()),
    scenarios: Object.freeze(
      data.scenarios.map((scenario) => deepFreeze(scenario)),
    ),
  })
}

function findRecord(records, id) {
  return records.find((record) => record.id === id) ?? null
}

function replaceRecord(records, id, nextRecord) {
  return records.map((record) => (record.id === id ? nextRecord : record))
}

function removeRecord(records, id) {
  return records.filter((record) => record.id !== id)
}

function assertUserBusinessOwnership(business) {
  if (business.isSyntheticDemo !== false) {
    throw new WorkspaceStoreError(
      'invalid_ownership',
      'User-created businesses must not be marked as synthetic demo records.',
    )
  }
}

function assertManualSource(record, label) {
  if (!isPlainObject(record.source) || record.source.kind !== 'manual') {
    throw new WorkspaceStoreError(
      'invalid_ownership',
      `${label} records created by the user must use the manual source.`,
    )
  }
}

/**
 * Builds a mutable local workspace store on top of the read-only repository.
 * Only user-created records are persisted; seeded demo records are injected on
 * every rebuild and are never written back to storage.
 */
export function createWorkspaceStore({
  storage = null,
  storageKey = WORKSPACE_DATA_STORAGE_KEY,
  seeds = DEFAULT_SEEDS,
} = {}) {
  const seedBusinessIds = new Set(seeds.businesses.map((business) => business.id))
  const seedProductIds = new Set(seeds.products.map((product) => product.id))
  const seedSalesRecordIds = new Set(
    seeds.salesRecords.map((record) => record.id),
  )

  let userData = freezeUserData(createEmptyUserData())
  let loadStatus = 'ready'
  let loadError = null
  let persistenceError = null
  let canPersist = Boolean(storage)
  let revision = 0
  let snapshot = null
  const listeners = new Set()

  function buildRepository(data = userData) {
    return createDataRepository({
      businesses: [...seeds.businesses, ...data.businesses],
      products: [...seeds.products, ...data.products],
      salesRecords: [...seeds.salesRecords, ...data.salesRecords],
      scenarios: data.scenarios,
    })
  }

  let repository = buildRepository(userData)

  function buildSnapshot() {
    return Object.freeze({
      repository,
      revision,
      loadStatus,
      loadError,
      persistenceError,
      storageAvailable: Boolean(storage),
      canManageData:
        loadStatus === 'ready' || loadStatus === 'unavailable',
    })
  }

  function refreshSnapshot() {
    snapshot = buildSnapshot()
  }

  function emit() {
    for (const listener of listeners) {
      listener()
    }
  }

  function assertUnlocked() {
    if (loadStatus === 'corrupt' || loadStatus === 'incompatible') {
      throw new WorkspaceStoreError(
        'storage_locked',
        'Saved data could not be loaded. Reset local data before making changes.',
      )
    }
  }

  function assertNoDuplicate(repositoryRecords, id) {
    if (repositoryRecords.getById(id)) {
      throw new WorkspaceStoreError(
        'duplicate',
        `A record with the identifier ${id} already exists.`,
      )
    }
  }

  function assertSeedBusinessWritable(businessId) {
    if (seedBusinessIds.has(businessId)) {
      throw new WorkspaceStoreError(
        'seed_business_locked',
        'Synthetic demo businesses are read-only. Create a new business to manage your own records.',
      )
    }
  }

  function commit(nextUserData, { requirePersistence = false } = {}) {
    assertUnlocked()

    const frozen = freezeUserData(nextUserData)
    // Rebuild first. If validation or referential integrity fails, the current
    // in-memory and persisted state stays untouched.
    const candidate = buildRepository(frozen)

    if (requirePersistence && canPersist && storage) {
      // Import batches must be all-or-nothing. Write the candidate before
      // replacing in-memory state so a storage failure cannot leave a partial
      // import visible for the rest of the session.
      const writeResult = writePersistedUserData(storage, storageKey, frozen)

      if (!writeResult.ok) {
        throw new WorkspaceStoreError(
          'storage_write_failed',
          'The operation could not be saved to local storage. No changes were applied.',
        )
      }
    }

    userData = frozen
    repository = candidate
    revision += 1
    persistenceError = null

    if (!requirePersistence && canPersist && storage) {
      const writeResult = writePersistedUserData(storage, storageKey, userData)

      if (!writeResult.ok) {
        persistenceError = {
          code: writeResult.code,
          message: writeResult.message,
        }
      }
    }

    refreshSnapshot()
    emit()
  }

  function load() {
    const result = readPersistedUserData(storage, storageKey)

    if (!result.available) {
      loadStatus = 'unavailable'
      loadError = null
      canPersist = false
      userData = freezeUserData(createEmptyUserData())
      repository = buildRepository(userData)
      return
    }

    if (!result.ok) {
      loadStatus =
        result.code === 'incompatible_version' ? 'incompatible' : 'corrupt'
      loadError = { code: result.code, message: result.message }
      canPersist = false
      userData = freezeUserData(createEmptyUserData())
      repository = buildRepository(userData)
      return
    }

    const candidateUserData = {
      businesses: result.data.businesses,
      products: result.data.products,
      salesRecords: result.data.salesRecords,
      scenarios: result.data.scenarios.map(cloneAndFreezeScenarioRun),
    }

    try {
      candidateUserData.businesses.forEach(assertUserBusinessOwnership)
      candidateUserData.products.forEach((product) => {
        assertManualSource(product, 'Product')
        if (seedBusinessIds.has(product.businessId)) {
          throw new WorkspaceStoreError(
            'invalid_ownership',
            'User products cannot be attached to a synthetic demo business.',
          )
        }
      })
      candidateUserData.salesRecords.forEach((record) => {
        assertManualSource(record, 'Sales')
        if (seedBusinessIds.has(record.businessId)) {
          throw new WorkspaceStoreError(
            'invalid_ownership',
            'User sales records cannot be attached to a synthetic demo business.',
          )
        }
      })
      candidateUserData.scenarios.forEach((scenario) => {
        assertManualSource(scenario, 'Scenario')
        if (seedBusinessIds.has(scenario.businessId)) {
          throw new WorkspaceStoreError(
            'invalid_ownership',
            'User scenarios cannot be attached to a synthetic demo business.',
          )
        }
      })

      const candidateRepository = buildRepository(candidateUserData)

      userData = freezeUserData(copyUserData(candidateUserData))
      repository = candidateRepository
      loadStatus = 'ready'
      loadError = null
      canPersist = true
    } catch (error) {
      loadStatus = 'corrupt'
      loadError = {
        code: 'validation_failed',
        message:
          'Saved workspace data could not be validated as a complete dataset.',
        details: Array.isArray(error.details) ? error.details : [],
      }
      canPersist = false
      userData = freezeUserData(createEmptyUserData())
      repository = buildRepository(userData)
    }
  }

  function createBusiness(entity) {
    assertBusiness(entity)
    assertNoDuplicate(repository.businesses, entity.id)

    const record = Object.freeze({
      ...entity,
      isSyntheticDemo: false,
    })

    commit({
      ...userData,
      businesses: [...userData.businesses, record],
    })

    return record
  }

  function updateBusiness(id, entity) {
    if (seedBusinessIds.has(id)) {
      throw new WorkspaceStoreError(
        'seed_record_immutable',
        'Synthetic demo businesses are read-only.',
      )
    }

    const existing = findRecord(userData.businesses, id)

    if (!existing) {
      throw new WorkspaceStoreError(
        'not_found',
        'The business no longer exists.',
      )
    }

    if (entity.id !== id) {
      throw new WorkspaceStoreError(
        'invalid_identifier',
        'A business identifier cannot be changed.',
      )
    }

    if (entity.baseCurrency !== existing.baseCurrency) {
      const hasProducts =
        repository.products.getByBusinessId(id).length > 0
      const hasSales = repository.salesRecords.getByBusinessId(id).length > 0

      if (hasProducts || hasSales) {
        throw new WorkspaceStoreError(
          'currency_change_blocked',
          'The business currency cannot change while it has products or sales records.',
        )
      }
    }

    const record = Object.freeze({
      ...entity,
      id,
      createdAt: existing.createdAt,
      isSyntheticDemo: false,
    })

    commit({
      ...userData,
      businesses: replaceRecord(userData.businesses, id, record),
    })

    return record
  }

  function removeBusiness(id) {
    if (seedBusinessIds.has(id)) {
      throw new WorkspaceStoreError(
        'seed_record_immutable',
        'Synthetic demo businesses are read-only.',
      )
    }

    const existing = findRecord(userData.businesses, id)

    if (!existing) {
      throw new WorkspaceStoreError(
        'not_found',
        'The business no longer exists.',
      )
    }

    const hasProducts = repository.products.getByBusinessId(id).length > 0
    const hasSales = repository.salesRecords.getByBusinessId(id).length > 0
    const hasScenarios = repository.scenarios.getByBusinessId(id).length > 0

    if (hasProducts || hasSales || hasScenarios) {
      throw new WorkspaceStoreError(
        'business_has_records',
        'Delete this business after removing its products, sales records, and scenarios.',
      )
    }

    commit({
      ...userData,
      businesses: removeRecord(userData.businesses, id),
    })

    return true
  }

  function createProduct(entity) {
    assertProduct(entity)
    assertSeedBusinessWritable(entity.businessId)
    assertNoDuplicate(repository.products, entity.id)

    const business = repository.businesses.getById(entity.businessId)

    if (!business) {
      throw new WorkspaceStoreError(
        'missing_reference',
        'The product must belong to an existing business.',
      )
    }

    const record = Object.freeze({
      ...entity,
      scope: 'business',
      source: { kind: 'manual' },
    })

    commit({
      ...userData,
      products: [...userData.products, record],
    })

    return record
  }

  function updateProduct(id, entity) {
    if (seedProductIds.has(id)) {
      throw new WorkspaceStoreError(
        'seed_record_immutable',
        'Synthetic demo products are read-only.',
      )
    }

    const existing = findRecord(userData.products, id)

    if (!existing) {
      throw new WorkspaceStoreError(
        'not_found',
        'The product no longer exists.',
      )
    }

    if (entity.id !== id) {
      throw new WorkspaceStoreError(
        'invalid_identifier',
        'A product identifier cannot be changed.',
      )
    }

    if (entity.businessId !== existing.businessId) {
      throw new WorkspaceStoreError(
        'business_mismatch',
        'A product cannot move between businesses.',
      )
    }

    const record = Object.freeze({
      ...entity,
      id,
      businessId: existing.businessId,
      scope: 'business',
      createdAt: existing.createdAt,
      source: { kind: 'manual' },
    })

    commit({
      ...userData,
      products: replaceRecord(userData.products, id, record),
    })

    return record
  }

  function removeProduct(id) {
    if (seedProductIds.has(id)) {
      throw new WorkspaceStoreError(
        'seed_record_immutable',
        'Synthetic demo products are read-only.',
      )
    }

    const existing = findRecord(userData.products, id)

    if (!existing) {
      throw new WorkspaceStoreError(
        'not_found',
        'The product no longer exists.',
      )
    }

    const hasSales = repository.salesRecords
      .getAll()
      .some((record) => record.productId === id)

    if (hasSales) {
      throw new WorkspaceStoreError(
        'product_has_sales',
        'Delete this product after removing its sales records.',
      )
    }

    commit({
      ...userData,
      products: removeRecord(userData.products, id),
    })

    return true
  }

  function createSalesRecord(entity) {
    assertSalesRecord(entity)
    assertSeedBusinessWritable(entity.businessId)
    assertNoDuplicate(repository.salesRecords, entity.id)

    const business = repository.businesses.getById(entity.businessId)

    if (!business) {
      throw new WorkspaceStoreError(
        'missing_reference',
        'The sales record must belong to an existing business.',
      )
    }

    const product = repository.products.getById(entity.productId)

    if (!product) {
      throw new WorkspaceStoreError(
        'missing_reference',
        'The sales record must reference an existing product.',
      )
    }

    if (product.businessId !== entity.businessId) {
      throw new WorkspaceStoreError(
        'business_mismatch',
        'The selected product belongs to another business.',
      )
    }

    const record = Object.freeze({
      ...entity,
      source: { kind: 'manual' },
    })

    commit({
      ...userData,
      salesRecords: [...userData.salesRecords, record],
    })

    return record
  }

  function updateSalesRecord(id, entity) {
    if (seedSalesRecordIds.has(id)) {
      throw new WorkspaceStoreError(
        'seed_record_immutable',
        'Synthetic demo sales records are read-only.',
      )
    }

    const existing = findRecord(userData.salesRecords, id)

    if (!existing) {
      throw new WorkspaceStoreError(
        'not_found',
        'The sales record no longer exists.',
      )
    }

    if (entity.id !== id) {
      throw new WorkspaceStoreError(
        'invalid_identifier',
        'A sales record identifier cannot be changed.',
      )
    }

    if (entity.businessId !== existing.businessId) {
      throw new WorkspaceStoreError(
        'business_mismatch',
        'A sales record cannot move between businesses.',
      )
    }

    const product = repository.products.getById(entity.productId)

    if (!product) {
      throw new WorkspaceStoreError(
        'missing_reference',
        'The sales record must reference an existing product.',
      )
    }

    if (product.businessId !== entity.businessId) {
      throw new WorkspaceStoreError(
        'business_mismatch',
        'The selected product belongs to another business.',
      )
    }

    const record = Object.freeze({
      ...entity,
      id,
      businessId: existing.businessId,
      createdAt: existing.createdAt,
      source: { kind: 'manual' },
    })

    commit({
      ...userData,
      salesRecords: replaceRecord(userData.salesRecords, id, record),
    })

    return record
  }

  function removeSalesRecord(id) {
    if (seedSalesRecordIds.has(id)) {
      throw new WorkspaceStoreError(
        'seed_record_immutable',
        'Synthetic demo sales records are read-only.',
      )
    }

    const existing = findRecord(userData.salesRecords, id)

    if (!existing) {
      throw new WorkspaceStoreError(
        'not_found',
        'The sales record no longer exists.',
      )
    }

    commit({
      ...userData,
      salesRecords: removeRecord(userData.salesRecords, id),
    })

    return true
  }

  function createScenario(entity) {
    assertScenarioRun(entity)
    assertSeedBusinessWritable(entity.businessId)
    assertNoDuplicate(repository.scenarios, entity.id)

    const business = repository.businesses.getById(entity.businessId)

    if (!business) {
      throw new WorkspaceStoreError(
        'missing_reference',
        'The scenario must belong to an existing business.',
      )
    }

    if (business.isSyntheticDemo === true) {
      throw new WorkspaceStoreError(
        'seed_business_locked',
        'Synthetic demo businesses are read-only. Create a new business to save scenarios.',
      )
    }

    const product = repository.products.getById(entity.productId)

    if (!product) {
      throw new WorkspaceStoreError(
        'missing_reference',
        'The scenario must reference an existing product.',
      )
    }

    if (
      product.scope !== 'business' ||
      product.businessId !== entity.businessId
    ) {
      throw new WorkspaceStoreError(
        'business_mismatch',
        'The scenario product belongs to another business.',
      )
    }

    // Copy and deep-freeze the record so later metadata edits or caller-held
    // references cannot mutate the historical snapshots.
    const record = cloneAndFreezeScenarioRun(entity)

    commit(
      {
        ...userData,
        scenarios: [...userData.scenarios, record],
      },
      { requirePersistence: true },
    )

    return record
  }

  function updateScenarioMetadata(
    id,
    { businessId, name, description, now = new Date().toISOString() } = {},
  ) {
    assertUnlocked()

    if (typeof businessId !== 'string' || businessId.trim() === '') {
      throw new WorkspaceStoreError(
        'missing_reference',
        'A business is required to update a scenario.',
      )
    }

    const existing = findRecord(userData.scenarios, id)

    if (!existing) {
      throw new WorkspaceStoreError(
        'not_found',
        'The scenario no longer exists.',
      )
    }

    if (existing.businessId !== businessId) {
      throw new WorkspaceStoreError(
        'business_mismatch',
        'The scenario belongs to another business.',
      )
    }

    const nextName =
      name === undefined
        ? existing.name
        : typeof name === 'string'
          ? name.trim()
          : name
    const nextDescription =
      description === undefined ? existing.description : description

    const record = cloneAndFreezeScenarioRun({
      ...existing,
      name: nextName,
      description: nextDescription,
      updatedAt: now,
    })

    assertScenarioRun(record)

    commit({
      ...userData,
      scenarios: replaceRecord(userData.scenarios, id, record),
    })

    return record
  }

  function removeScenario(id, { businessId } = {}) {
    assertUnlocked()

    if (typeof businessId !== 'string' || businessId.trim() === '') {
      throw new WorkspaceStoreError(
        'missing_reference',
        'A business is required to remove a scenario.',
      )
    }

    const existing = findRecord(userData.scenarios, id)

    if (!existing) {
      throw new WorkspaceStoreError(
        'not_found',
        'The scenario no longer exists.',
      )
    }

    if (existing.businessId !== businessId) {
      throw new WorkspaceStoreError(
        'business_mismatch',
        'The scenario belongs to another business.',
      )
    }

    commit({
      ...userData,
      scenarios: removeRecord(userData.scenarios, id),
    })

    return true
  }

  function importRecords({ businessId, products = [], salesRecords = [] } = {}) {
    assertUnlocked()

    if (typeof businessId !== 'string' || businessId.trim() === '') {
      throw new WorkspaceStoreError(
        'missing_reference',
        'An active business is required to import records.',
      )
    }

    assertSeedBusinessWritable(businessId)

    if (!Array.isArray(products) || !Array.isArray(salesRecords)) {
      throw new WorkspaceStoreError(
        'invalid_batch',
        'The import batch must contain product and sales arrays.',
      )
    }

    if (products.length === 0 && salesRecords.length === 0) {
      throw new WorkspaceStoreError(
        'empty_batch',
        'There are no valid records to import.',
      )
    }

    const business = repository.businesses.getById(businessId)

    if (!business) {
      throw new WorkspaceStoreError(
        'missing_reference',
        'The import must target an existing business.',
      )
    }

    if (business.status && business.status !== 'active') {
      throw new WorkspaceStoreError(
        'inactive_business',
        'Records can only be imported into an active business.',
      )
    }

    let nextProducts = userData.products.slice()
    const productIds = new Set(nextProducts.map((product) => product.id))

    for (const entity of products) {
      if (!isPlainObject(entity) || typeof entity.id !== 'string') {
        throw new WorkspaceStoreError(
          'invalid_batch',
          'Every imported product must be a valid product entity.',
        )
      }

      if (entity.businessId !== undefined && entity.businessId !== businessId) {
        throw new WorkspaceStoreError(
          'business_mismatch',
          'An imported product cannot belong to another business.',
        )
      }

      const existingUserProduct = findRecord(userData.products, entity.id)

      if (existingUserProduct) {
        if (existingUserProduct.businessId !== businessId) {
          throw new WorkspaceStoreError(
            'business_mismatch',
            'A product cannot move between businesses.',
          )
        }

        const record = Object.freeze({
          ...entity,
          id: entity.id,
          businessId,
          scope: 'business',
          createdAt: existingUserProduct.createdAt,
          source: { kind: 'manual' },
        })

        assertProduct(record)
        nextProducts = replaceRecord(nextProducts, entity.id, record)
        continue
      }

      if (repository.products.getById(entity.id) || productIds.has(entity.id)) {
        throw new WorkspaceStoreError(
          'duplicate',
          `A product with the identifier ${entity.id} already exists.`,
        )
      }

      const record = Object.freeze({
        ...entity,
        businessId,
        scope: 'business',
        source: { kind: 'manual' },
      })

      assertProduct(record)
      nextProducts.push(record)
      productIds.add(entity.id)
    }

    const productsById = new Map(
      [...repository.products.getAll(), ...nextProducts].map((product) => [
        product.id,
        product,
      ]),
    )
    const nextSalesRecords = userData.salesRecords.slice()
    const salesRecordIds = new Set(
      nextSalesRecords.map((record) => record.id),
    )

    for (const entity of salesRecords) {
      if (!isPlainObject(entity) || typeof entity.id !== 'string') {
        throw new WorkspaceStoreError(
          'invalid_batch',
          'Every imported sales record must be a valid sales entity.',
        )
      }

      if (entity.businessId !== undefined && entity.businessId !== businessId) {
        throw new WorkspaceStoreError(
          'business_mismatch',
          'An imported sales record cannot belong to another business.',
        )
      }

      if (
        repository.salesRecords.getById(entity.id) ||
        salesRecordIds.has(entity.id)
      ) {
        throw new WorkspaceStoreError(
          'duplicate',
          `A sales record with the identifier ${entity.id} already exists.`,
        )
      }

      const record = Object.freeze({
        ...entity,
        businessId,
        source: { kind: 'manual' },
      })

      assertSalesRecord(record)

      const product = productsById.get(record.productId)

      if (!product) {
        throw new WorkspaceStoreError(
          'missing_reference',
          'The imported sales record must reference an existing product.',
        )
      }

      if (product.businessId !== businessId) {
        throw new WorkspaceStoreError(
          'business_mismatch',
          'The imported sales record references a product in another business.',
        )
      }

      if (record.currency !== business.baseCurrency) {
        throw new WorkspaceStoreError(
          'currency_mismatch',
          'The imported sales record currency must match the business base currency.',
        )
      }

      nextSalesRecords.push(record)
      salesRecordIds.add(record.id)
    }

    commit(
      {
        ...userData,
        products: nextProducts,
        salesRecords: nextSalesRecords,
      },
      { requirePersistence: true },
    )

    const importedProductIds = new Set(products.map((product) => product.id))
    const importedSalesRecordIds = new Set(
      salesRecords.map((record) => record.id),
    )

    return {
      products: nextProducts.filter((product) =>
        importedProductIds.has(product.id),
      ),
      salesRecords: nextSalesRecords.filter((record) =>
        importedSalesRecordIds.has(record.id),
      ),
    }
  }

  function resetLocalData() {
    const result = clearPersistedUserData(storage, storageKey)

    if (!result.ok) {
      throw new WorkspaceStoreError(
        'storage_write_failed',
        'Saved workspace data could not be reset.',
      )
    }

    userData = freezeUserData(createEmptyUserData())
    repository = buildRepository(userData)
    loadStatus = storage ? 'ready' : 'unavailable'
    loadError = null
    persistenceError = null
    canPersist = Boolean(storage)
    revision += 1
    refreshSnapshot()
    emit()

    return snapshot
  }

  function subscribe(listener) {
    listeners.add(listener)

    return () => {
      listeners.delete(listener)
    }
  }

  function getSnapshot() {
    return snapshot
  }

  load()
  refreshSnapshot()

  const actions = Object.freeze({
    createBusiness,
    updateBusiness,
    removeBusiness,
    createProduct,
    updateProduct,
    removeProduct,
    createSalesRecord,
    updateSalesRecord,
    removeSalesRecord,
    createScenario,
    updateScenarioMetadata,
    removeScenario,
    importRecords,
  })

  return Object.freeze({
    subscribe,
    getSnapshot,
    actions,
    resetLocalData,
    getRepository: () => repository,
    seedBusinessIds,
    seedProductIds,
    seedSalesRecordIds,
  })
}
