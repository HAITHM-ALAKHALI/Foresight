import assert from 'node:assert/strict'
import test from 'node:test'
import {
  cloneAndFreezeScenarioRun,
  validateScenarioRun,
} from '../src/domain/entities/scenarioRun.js'
import {
  WORKSPACE_DATA_SCHEMA_VERSION,
  WORKSPACE_DATA_STORAGE_KEY,
} from '../src/data/persistence/localDataPersistence.js'
import { migrateUserData } from '../src/data/persistence/migrations.js'
import { createDataRepository } from '../src/data/repositories/createDataRepository.js'
import { createWorkspaceStore } from '../src/data/store/createWorkspaceStore.js'
import {
  buildBusinessEntity,
  buildProductEntity,
  buildSalesRecordEntity,
} from '../src/features/management/entityFactory.js'
import { resolveWorkspace } from '../src/features/workspace/resolveWorkspace.js'
import { seedProducts } from '../src/data/seed/index.js'
import { pricingConstantElasticityEngine } from '../src/engines/pricingConstantElasticity/engine.js'
import { simulatePriceChange } from '../src/features/simulation/domain/simulatePriceChange.js'

const STORAGE_KEY = WORKSPACE_DATA_STORAGE_KEY
const NOW = '2026-12-08T10:00:00.000Z'
const LATER = '2026-12-08T11:00:00.000Z'

function createMemoryStorage(initialEntries = {}) {
  const data = new Map(Object.entries(initialEntries))
  const writes = []

  return {
    writes,
    getItem(key) {
      return data.has(key) ? data.get(key) : null
    },
    setItem(key, value) {
      writes.push({ key, value: String(value) })
      data.set(key, String(value))
    },
    removeItem(key) {
      data.delete(key)
    },
    readJson(key) {
      const raw = data.get(key)
      return raw === undefined ? null : JSON.parse(raw)
    },
  }
}

function makeBusiness(overrides = {}) {
  const result = buildBusinessEntity(
    {
      nameEn: 'Scenario Business',
      nameAr: '',
      baseCurrency: 'USD',
      location: 'Test',
      ownerName: 'Tester',
      ...overrides,
    },
    { existingIds: new Set(), now: NOW },
  )

  assert.equal(result.valid, true, JSON.stringify(result.errors))
  return result.entity
}

function makeProduct(business, overrides = {}) {
  const result = buildProductEntity(
    {
      sku: 'SCN-1',
      nameEn: 'Scenario Product',
      nameAr: '',
      categoryEn: 'Test',
      categoryAr: '',
      price: '5',
      unitCost: '100',
      suggestedPrice: '',
      priceElasticity: '-20',
      ...overrides,
    },
    { business, existingIds: new Set(), now: NOW },
  )

  assert.equal(result.valid, true, JSON.stringify(result.errors))
  return result.entity
}

function makeSale(business, product) {
  const result = buildSalesRecordEntity(
    {
      productId: product.id,
      periodStart: '2024-01-01',
      periodEnd: '2024-01-31',
      granularity: 'month',
      unitsSold: '12',
      returnsUnits: '',
    },
    {
      business,
      products: [product],
      existingIds: new Set(),
      now: NOW,
    },
  )

  assert.equal(result.valid, true, JSON.stringify(result.errors))
  return result.entity
}

function makeScenarioRun(overrides = {}) {
  const simulation = simulatePriceChange({
    currentPrice: 5,
    unitCost: 100,
    currentQuantity: 12,
    proposedPrice: 10,
    priceElasticity: -20,
  })

  const scenario = {
    id: 'scenario-1',
    businessId: 'business-1',
    productId: 'product-1',
    name: 'Extreme price scenario',
    description: '',
    createdAt: NOW,
    updatedAt: NOW,
    schemaVersion: 1,
    source: { kind: 'manual' },
    engine: {
      id: 'pricing.constant-elasticity',
      version: '1.0.0',
    },
    currency: 'USD',
    productSnapshot: {
      id: 'product-1',
      sku: 'SCN-1',
      name: { en: 'Scenario Product', ar: 'منتج السيناريو' },
      category: { en: 'Test', ar: 'اختبار' },
    },
    inputs: {
      productId: 'product-1',
      currentPrice: 5,
      unitCost: 100,
      currentQuantity: 12,
      priceElasticity: -20,
      proposedPrice: 10,
    },
    baseline: {
      monthlyUnits: 12,
      source: 'computed',
      confidence: 'low',
      unitsBasis: 'gross',
      warnings: [{ code: 'limited_history', recordIds: [] }],
      coverage: { spanMonths: 1, earliest: '2024-01-01', latest: '2024-01-31' },
      totals: { unitsSold: 12, recordCount: 1 },
    },
    result: {
      current: simulation.current,
      proposed: simulation.proposed,
      changes: simulation.changes,
      assumptions: simulation.assumptions,
      warnings: [],
    },
    ...overrides,
  }

  if (overrides.productId !== undefined) {
    if (overrides.inputs === undefined) {
      scenario.inputs.productId = overrides.productId
    }

    if (overrides.productSnapshot === undefined) {
      scenario.productSnapshot.id = overrides.productId
    }
  }

  return scenario
}

function makeScenarioRunForInputs(simulationInputs, overrides = {}) {
  const simulation = simulatePriceChange(simulationInputs)
  const base = makeScenarioRun(overrides)
  const scenario = {
    ...base,
    inputs: {
      productId: base.productId,
      currentPrice: simulationInputs.currentPrice,
      unitCost: simulationInputs.unitCost,
      currentQuantity: simulationInputs.currentQuantity,
      priceElasticity: simulationInputs.priceElasticity,
      proposedPrice: simulationInputs.proposedPrice,
    },
    baseline: {
      ...base.baseline,
      monthlyUnits: simulationInputs.currentQuantity,
      confidence:
        simulationInputs.currentQuantity > 0
          ? base.baseline.confidence
          : 'none',
    },
    result: {
      current: simulation.current,
      proposed: simulation.proposed,
      changes: simulation.changes,
      assumptions: simulation.assumptions,
      warnings: [],
    },
  }

  return { ...scenario, ...overrides }
}

function createBusiness(store, overrides = {}) {
  return store.actions.createBusiness(makeBusiness(overrides))
}

function createProduct(store, business, overrides = {}) {
  return store.actions.createProduct(makeProduct(business, overrides))
}

function assertInvalidAt(result, field, label = field) {
  assert.equal(result.valid, false)
  assert.ok(
    result.errors.some((error) => error.field === field),
    `${label}: expected an error at ${field}; got ${JSON.stringify(result.errors)}`,
  )
}

// ---------------------------------------------------------------------------
// Domain
// ---------------------------------------------------------------------------

test('accepts a complete ScenarioRun snapshot', () => {
  const result = validateScenarioRun(makeScenarioRun())

  assert.equal(result.valid, true, JSON.stringify(result.errors))
})

test('rejects missing identity and metadata fields', () => {
  for (const field of [
    'id',
    'businessId',
    'productId',
    'name',
    'createdAt',
    'updatedAt',
    'engine',
    'currency',
    'source',
    'productSnapshot',
    'inputs',
    'baseline',
    'result',
  ]) {
    const scenario = makeScenarioRun()
    delete scenario[field]
    assertInvalidAt(validateScenarioRun(scenario), field)
  }
})

test('rejects mismatched product identities', () => {
  const snapshotMismatch = makeScenarioRun()
  snapshotMismatch.productSnapshot.id = 'other-product'
  assertInvalidAt(
    validateScenarioRun(snapshotMismatch),
    'productSnapshot.id',
  )

  const inputMismatch = makeScenarioRun()
  inputMismatch.inputs.productId = 'other-product'
  assertInvalidAt(validateScenarioRun(inputMismatch), 'inputs.productId')

  const engineMismatch = makeScenarioRun()
  engineMismatch.engine.id = 'pricing.other-engine'
  assertInvalidAt(validateScenarioRun(engineMismatch), 'engine.id')
})

test('rejects invalid elasticity and non-finite inputs', () => {
  for (const elasticity of [0, 23, Number.NaN, Infinity]) {
    const scenario = makeScenarioRun()
    scenario.inputs.priceElasticity = elasticity
    assertInvalidAt(validateScenarioRun(scenario), 'inputs.priceElasticity')
  }

  const nonFinite = makeScenarioRun()
  nonFinite.inputs.proposedPrice = Number.NaN
  assertInvalidAt(validateScenarioRun(nonFinite), 'inputs.proposedPrice')
})

test('rejects invalid baseline metadata and mismatched monthly units', () => {
  const source = makeScenarioRun()
  source.baseline.source = 'guessed'
  assertInvalidAt(validateScenarioRun(source), 'baseline.source')

  const confidence = makeScenarioRun()
  confidence.baseline.confidence = 'very-high'
  assertInvalidAt(validateScenarioRun(confidence), 'baseline.confidence')

  const warning = makeScenarioRun()
  warning.baseline.warnings = [{ code: 'limited_history', recordIds: 'not-an-array' }]
  assertInvalidAt(
    validateScenarioRun(warning),
    'baseline.warnings[0].recordIds',
  )

  const quantity = makeScenarioRun()
  quantity.baseline.monthlyUnits = 11
  assertInvalidAt(validateScenarioRun(quantity), 'baseline.monthlyUnits')
})

test('rejects invalid simulation result snapshots', () => {
  const nonFiniteMetric = makeScenarioRun()
  nonFiniteMetric.result.current.revenue = Number.NaN
  assertInvalidAt(
    validateScenarioRun(nonFiniteMetric),
    'result.current.revenue',
  )

  const invalidDirection = makeScenarioRun()
  invalidDirection.result.changes.price.direction = 'sideways'
  assertInvalidAt(
    validateScenarioRun(invalidDirection),
    'result.changes.price.direction',
  )

  const missingWarnings = makeScenarioRun()
  delete missingWarnings.result.warnings
  assertInvalidAt(validateScenarioRun(missingWarnings), 'result.warnings')

  const positiveAssumption = makeScenarioRun()
  positiveAssumption.result.assumptions.priceElasticity = 23
  assertInvalidAt(
    validateScenarioRun(positiveAssumption),
    'result.assumptions.priceElasticity',
  )
})

test('rejects inconsistent current and proposed result metrics', () => {
  const cases = [
    [
      'current revenue',
      (scenario) => {
        scenario.result.current.revenue += 1
      },
      'result.current.revenue',
    ],
    [
      'proposed revenue',
      (scenario) => {
        scenario.result.proposed.revenue += 1
      },
      'result.proposed.revenue',
    ],
    [
      'current total cost',
      (scenario) => {
        scenario.result.current.totalCost += 1
      },
      'result.current.totalCost',
    ],
    [
      'proposed total cost',
      (scenario) => {
        scenario.result.proposed.totalCost += 1
      },
      'result.proposed.totalCost',
    ],
    [
      'current gross profit',
      (scenario) => {
        scenario.result.current.grossProfit += 1
      },
      'result.current.grossProfit',
    ],
    [
      'proposed gross profit',
      (scenario) => {
        scenario.result.proposed.grossProfit += 1
      },
      'result.proposed.grossProfit',
    ],
    [
      'profit margin',
      (scenario) => {
        scenario.result.proposed.profitMargin += 5
      },
      'result.proposed.profitMargin',
    ],
    [
      'current profit margin',
      (scenario) => {
        scenario.result.current.profitMargin += 5
      },
      'result.current.profitMargin',
    ],
  ]

  for (const [label, mutate, field] of cases) {
    const scenario = makeScenarioRun()
    mutate(scenario)
    assertInvalidAt(validateScenarioRun(scenario), field, label)
  }
})

test('rejects inconsistent result changes', () => {
  const cases = [
    [
      'difference',
      (scenario) => {
        scenario.result.changes.revenue.difference += 1
      },
      'result.changes.revenue.difference',
    ],
    [
      'percentage change',
      (scenario) => {
        scenario.result.changes.revenue.percentChange += 1
      },
      'result.changes.revenue.percentChange',
    ],
    [
      'direction',
      (scenario) => {
        scenario.result.changes.revenue.direction =
          scenario.result.changes.revenue.direction === 'increase'
            ? 'decrease'
            : 'increase'
      },
      'result.changes.revenue.direction',
    ],
  ]

  for (const [label, mutate, field] of cases) {
    const scenario = makeScenarioRun()
    mutate(scenario)
    assertInvalidAt(validateScenarioRun(scenario), field, label)
  }
})

test('rejects an inconsistent price ratio', () => {
  const scenario = makeScenarioRun()
  scenario.result.assumptions.priceRatio += 0.1
  assertInvalidAt(validateScenarioRun(scenario), 'result.assumptions.priceRatio')
})

test('rejects non-finite derived metrics and change values', () => {
  const metric = makeScenarioRun()
  metric.result.current.revenue = Infinity
  assertInvalidAt(validateScenarioRun(metric), 'result.current.revenue')

  const change = makeScenarioRun()
  change.result.changes.revenue.difference = Number.NaN
  assertInvalidAt(
    validateScenarioRun(change),
    'result.changes.revenue.difference',
  )
})

test('accepts genuine engine output, zero revenue, fractional demand, and extreme values', () => {
  // Genuine wrapper output.
  const inputs = {
    currentPrice: 5,
    unitCost: 100,
    currentQuantity: 12,
    proposedPrice: 10,
    priceElasticity: -20,
  }
  const engineResult = pricingConstantElasticityEngine.run(inputs)
  const engineScenario = makeScenarioRun({
    result: {
      current: engineResult.current,
      proposed: engineResult.proposed,
      changes: engineResult.changes,
      assumptions: engineResult.assumptions,
      warnings: engineResult.warnings,
    },
  })
  assert.equal(
    validateScenarioRun(engineScenario).valid,
    true,
    JSON.stringify(validateScenarioRun(engineScenario).errors),
  )

  // Zero revenue and zero quantity.
  const zeroRevenue = makeScenarioRunForInputs({
    currentPrice: 5,
    unitCost: 100,
    currentQuantity: 0,
    proposedPrice: 10,
    priceElasticity: -20,
  })
  assert.equal(zeroRevenue.result.current.revenue, 0)
  assert.equal(
    validateScenarioRun(zeroRevenue).valid,
    true,
    JSON.stringify(validateScenarioRun(zeroRevenue).errors),
  )

  // Fractional demand (0 < Q1 < 1).
  const fractional = makeScenarioRunForInputs(inputs)
  assert.ok(fractional.result.proposed.quantity > 0)
  assert.ok(fractional.result.proposed.quantity < 1)
  assert.equal(
    validateScenarioRun(fractional).valid,
    true,
    JSON.stringify(validateScenarioRun(fractional).errors),
  )

  // Extreme but finite valid result.
  const extreme = makeScenarioRunForInputs({
    currentPrice: 100,
    unitCost: 40,
    currentQuantity: 1e9,
    proposedPrice: 90,
    priceElasticity: -1.2,
  })
  assert.ok(extreme.result.proposed.revenue > 1e11)
  assert.ok(Number.isFinite(extreme.result.proposed.revenue))
  assert.equal(
    validateScenarioRun(extreme).valid,
    true,
    JSON.stringify(validateScenarioRun(extreme).errors),
  )
})

test('copies and deep-freezes scenario snapshots', () => {
  const original = makeScenarioRun()
  const frozen = cloneAndFreezeScenarioRun(original)

  assert.notEqual(frozen, original)
  assert.ok(Object.isFrozen(frozen))
  assert.ok(Object.isFrozen(frozen.result))
  assert.ok(Object.isFrozen(frozen.result.current))
  assert.ok(Object.isFrozen(frozen.productSnapshot.name))

  const originalRevenue = original.result.current.revenue
  assert.throws(() => {
    frozen.result.current.revenue = 0
  }, TypeError)
  assert.equal(original.result.current.revenue, originalRevenue)
})

test('accepts an empty optional description', () => {
  assert.equal(validateScenarioRun(makeScenarioRun()).valid, true)
})

// ---------------------------------------------------------------------------
// Migration
// ---------------------------------------------------------------------------

test('migrates a v1 payload to v2 without mutating it', () => {
  const input = {
    schemaVersion: 1,
    savedAt: NOW,
    businesses: [{ id: 'business-1' }],
    products: [{ id: 'product-1' }],
    salesRecords: [{ id: 'sale-1' }],
  }

  const migrated = migrateUserData(input)

  assert.equal(migrated.schemaVersion, 2)
  assert.deepEqual(migrated.scenarios, [])
  assert.equal(input.schemaVersion, 1)
  assert.equal(input.scenarios, undefined)
  assert.equal(migrated.businesses, input.businesses)
  assert.equal(migrated.products, input.products)
  assert.equal(migrated.salesRecords, input.salesRecords)
})

test('migration is idempotent', () => {
  const input = { schemaVersion: 1, businesses: [], products: [], salesRecords: [] }
  const first = migrateUserData(input)
  const second = migrateUserData(first)

  assert.deepEqual(second, first)
})

test('migration preserves an existing scenario array', () => {
  const scenarios = [{ id: 'scenario-1' }]
  const migrated = migrateUserData({
    schemaVersion: 1,
    businesses: [],
    products: [],
    salesRecords: [],
    scenarios,
  })

  assert.equal(migrated.scenarios, scenarios)
})

// ---------------------------------------------------------------------------
// Store: load/migration
// ---------------------------------------------------------------------------

function buildV1WorkspacePayload() {
  const business = makeBusiness()
  const product = makeProduct(business)
  const sale = makeSale(business, product)

  return {
    business,
    product,
    sale,
    payload: {
      schemaVersion: 1,
      savedAt: NOW,
      businesses: [business],
      products: [product],
      salesRecords: [sale],
    },
  }
}

test('loads a v1 workspace without writing and without data loss', () => {
  const { business, product, sale, payload } = buildV1WorkspacePayload()
  const storage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(payload) })
  const store = createWorkspaceStore({ storage })

  assert.equal(store.getSnapshot().loadStatus, 'ready')
  assert.equal(store.getSnapshot().repository.scenarios.getAll().length, 0)
  assert.equal(
    store.getSnapshot().repository.businesses.getById(business.id)?.id,
    business.id,
  )
  assert.equal(
    store.getSnapshot().repository.products.getById(product.id)?.id,
    product.id,
  )
  assert.equal(
    store.getSnapshot().repository.salesRecords.getById(sale.id)?.id,
    sale.id,
  )
  assert.equal(storage.writes.length, 0)

  const persisted = storage.readJson(STORAGE_KEY)
  assert.equal(persisted.schemaVersion, 1)
  assert.equal(persisted.scenarios, undefined)
})

test('persists v2 scenarios only after the next successful mutation', () => {
  const { business, product, payload } = buildV1WorkspacePayload()
  const storage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(payload) })
  const store = createWorkspaceStore({ storage })

  store.actions.createScenario(
    makeScenarioRun({
      id: 'scenario-migrated',
      businessId: business.id,
      productId: product.id,
      productSnapshot: {
        id: product.id,
        sku: product.sku,
        name: product.name,
        category: product.category,
      },
    }),
  )

  const persisted = storage.readJson(STORAGE_KEY)
  assert.equal(persisted.schemaVersion, WORKSPACE_DATA_SCHEMA_VERSION)
  assert.equal(persisted.scenarios.length, 1)
  assert.equal(persisted.businesses.length, 1)
  assert.equal(persisted.products.length, 1)
  assert.equal(persisted.salesRecords.length, 1)
})

test('normalizes a missing scenario collection to an empty array', () => {
  const storage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify({
      schemaVersion: WORKSPACE_DATA_SCHEMA_VERSION,
      businesses: [],
      products: [],
      salesRecords: [],
    }),
  })
  const store = createWorkspaceStore({ storage })

  assert.equal(store.getSnapshot().loadStatus, 'ready')
  assert.equal(store.getSnapshot().repository.scenarios.getAll().length, 0)
})

test('rejects a malformed scenario collection and preserves the raw payload', () => {
  const rawValue = JSON.stringify({
    schemaVersion: WORKSPACE_DATA_SCHEMA_VERSION,
    businesses: [],
    products: [],
    salesRecords: [],
    scenarios: { invalid: true },
  })
  const storage = createMemoryStorage({ [STORAGE_KEY]: rawValue })
  const store = createWorkspaceStore({ storage })

  assert.equal(store.getSnapshot().loadStatus, 'corrupt')
  assert.equal(store.getSnapshot().canManageData, false)
  assert.equal(storage.getItem(STORAGE_KEY), rawValue)
})

test('preserves a future-version payload and refuses to load it', () => {
  const rawValue = JSON.stringify({
    schemaVersion: WORKSPACE_DATA_SCHEMA_VERSION + 5,
    businesses: [],
    products: [],
    salesRecords: [],
    scenarios: [],
  })
  const storage = createMemoryStorage({ [STORAGE_KEY]: rawValue })
  const store = createWorkspaceStore({ storage })

  assert.equal(store.getSnapshot().loadStatus, 'incompatible')
  assert.equal(store.getSnapshot().canManageData, false)
  assert.equal(storage.getItem(STORAGE_KEY), rawValue)
})

test('keeps scenario metadata/deletion locked when stored data is corrupt', () => {
  const storage = createMemoryStorage({ [STORAGE_KEY]: '{ not json' })
  const store = createWorkspaceStore({ storage })

  assert.equal(store.getSnapshot().loadStatus, 'corrupt')

  assert.throws(
    () =>
      store.actions.updateScenarioMetadata('scenario-1', {
        businessId: 'business-1',
        name: 'Blocked',
      }),
    (error) => error.code === 'storage_locked',
  )

  assert.throws(
    () =>
      store.actions.removeScenario('scenario-1', {
        businessId: 'business-1',
      }),
    (error) => error.code === 'storage_locked',
  )
})

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

function buildRepositoryFixture() {
  const businessA = makeBusiness({ nameEn: 'Business A' })
  const businessB = makeBusiness({ nameEn: 'Business B' })
  const productA = makeProduct(businessA, { sku: 'A-1', nameEn: 'Product A' })
  const productB = makeProduct(businessB, { sku: 'B-1', nameEn: 'Product B' })
  const scenarioA = makeScenarioRun({
    id: 'scenario-a',
    businessId: businessA.id,
    productId: productA.id,
    productSnapshot: {
      id: productA.id,
      sku: productA.sku,
      name: productA.name,
      category: productA.category,
    },
  })
  const scenarioB = makeScenarioRun({
    id: 'scenario-b',
    businessId: businessB.id,
    productId: productB.id,
    productSnapshot: {
      id: productB.id,
      sku: productB.sku,
      name: productB.name,
      category: productB.category,
    },
  })

  return {
    businessA,
    businessB,
    productA,
    productB,
    scenarioA,
    scenarioB,
  }
}

test('scopes scenarios by business in the repository', () => {
  const { businessA, businessB, productA, productB, scenarioA, scenarioB } =
    buildRepositoryFixture()
  const repository = createDataRepository({
    businesses: [businessA, businessB],
    products: [productA, productB],
    salesRecords: [],
    scenarios: [scenarioA, scenarioB],
  })

  assert.equal(repository.scenarios.getAll().length, 2)
  assert.equal(repository.scenarios.getById('scenario-a'), scenarioA)
  assert.deepEqual(
    repository.scenarios.getByBusinessId(businessA.id).map((item) => item.id),
    ['scenario-a'],
  )
  assert.deepEqual(
    repository.scenarios.getByBusinessId(businessB.id).map((item) => item.id),
    ['scenario-b'],
  )
  assert.deepEqual(repository.scenarios.getByBusinessId('missing'), [])
})

test('keeps historical scenarios when the product is missing', () => {
  const { businessA, scenarioA } = buildRepositoryFixture()
  const repository = createDataRepository({
    businesses: [businessA],
    products: [],
    salesRecords: [],
    scenarios: [scenarioA],
  })

  assert.equal(repository.scenarios.getById('scenario-a'), scenarioA)
})

test('rejects a scenario that references a product in another business', () => {
  const { businessA, productB, scenarioA } = buildRepositoryFixture()

  assert.throws(
    () =>
      createDataRepository({
        businesses: [businessA],
        products: [productB],
        salesRecords: [],
        scenarios: [scenarioA],
      }),
    (error) => error.name === 'DomainValidationError',
  )
})

// ---------------------------------------------------------------------------
// Store: CRUD and isolation
// ---------------------------------------------------------------------------

function createWorkspaceWithScenario() {
  const storage = createMemoryStorage()
  const store = createWorkspaceStore({ storage })
  const business = createBusiness(store)
  const product = createProduct(store, business)
  const scenario = store.actions.createScenario(
    makeScenarioRun({
      id: 'scenario-1',
      businessId: business.id,
      productId: product.id,
      productSnapshot: {
        id: product.id,
        sku: product.sku,
        name: product.name,
        category: product.category,
      },
    }),
  )

  return { storage, store, business, product, scenario }
}

test('creates, lists, updates metadata, and removes a scenario', () => {
  const { store, business, product, scenario } = createWorkspaceWithScenario()

  assert.equal(scenario.businessId, business.id)
  assert.equal(scenario.productId, product.id)
  assert.ok(Object.isFrozen(scenario))
  assert.ok(Object.isFrozen(scenario.result.current))
  assert.equal(
    store.getSnapshot().repository.scenarios.getByBusinessId(business.id).length,
    1,
  )

  const before = {
    inputs: JSON.stringify(scenario.inputs),
    baseline: JSON.stringify(scenario.baseline),
    productSnapshot: JSON.stringify(scenario.productSnapshot),
    result: JSON.stringify(scenario.result),
    engine: JSON.stringify(scenario.engine),
  }

  const updated = store.actions.updateScenarioMetadata('scenario-1', {
    businessId: business.id,
    name: 'Renamed scenario',
    description: 'Updated description',
    now: LATER,
  })

  assert.equal(updated.name, 'Renamed scenario')
  assert.equal(updated.description, 'Updated description')
  assert.equal(updated.createdAt, scenario.createdAt)
  assert.equal(updated.updatedAt, LATER)
  assert.equal(JSON.stringify(updated.inputs), before.inputs)
  assert.equal(JSON.stringify(updated.baseline), before.baseline)
  assert.equal(JSON.stringify(updated.productSnapshot), before.productSnapshot)
  assert.equal(JSON.stringify(updated.result), before.result)
  assert.equal(JSON.stringify(updated.engine), before.engine)

  assert.equal(
    store.actions.removeScenario('scenario-1', { businessId: business.id }),
    true,
  )
  assert.equal(
    store.getSnapshot().repository.scenarios.getByBusinessId(business.id).length,
    0,
  )
})

test('rejects duplicate scenario IDs', () => {
  const { store, business, product } = createWorkspaceWithScenario()

  assert.throws(
    () =>
      store.actions.createScenario(
        makeScenarioRun({
          id: 'scenario-1',
          businessId: business.id,
          productId: product.id,
        }),
      ),
    (error) => error.code === 'duplicate',
  )
})

test('rejects a missing product at scenario creation time', () => {
  const storage = createMemoryStorage()
  const store = createWorkspaceStore({ storage })
  const business = createBusiness(store)

  assert.throws(
    () =>
      store.actions.createScenario(
        makeScenarioRun({
          businessId: business.id,
          productId: 'missing-product',
          productSnapshot: {
            id: 'missing-product',
            sku: 'MISSING',
            name: { en: 'Missing' },
          },
        }),
      ),
    (error) => error.code === 'missing_reference',
  )
})

test('rejects scenarios for seed/demo businesses', () => {
  const storage = createMemoryStorage()
  const store = createWorkspaceStore({ storage })
  const seedProduct = seedProducts[0]

  assert.throws(
    () =>
      store.actions.createScenario(
        makeScenarioRun({
          businessId: 'northstar-supply',
          productId: seedProduct.id,
          productSnapshot: {
            id: seedProduct.id,
            sku: seedProduct.sku,
            name: seedProduct.name,
          },
        }),
      ),
    (error) => error.code === 'seed_business_locked',
  )
})

test('rejects a scenario product from another business', () => {
  const storage = createMemoryStorage()
  const store = createWorkspaceStore({ storage })
  const businessA = createBusiness(store, { nameEn: 'Business A' })
  const businessB = createBusiness(store, { nameEn: 'Business B' })
  const productB = createProduct(store, businessB, {
    sku: 'B-1',
    nameEn: 'Product B',
  })

  assert.throws(
    () =>
      store.actions.createScenario(
        makeScenarioRun({
          businessId: businessA.id,
          productId: productB.id,
          productSnapshot: {
            id: productB.id,
            sku: productB.sku,
            name: productB.name,
          },
        }),
      ),
    (error) => error.code === 'business_mismatch',
  )
})

test('rejects cross-business metadata updates and deletions', () => {
  const storage = createMemoryStorage()
  const store = createWorkspaceStore({ storage })
  const businessA = createBusiness(store, { nameEn: 'Business A' })
  const businessB = createBusiness(store, { nameEn: 'Business B' })
  const productA = createProduct(store, businessA, {
    sku: 'A-1',
    nameEn: 'Product A',
  })
  const productB = createProduct(store, businessB, {
    sku: 'B-1',
    nameEn: 'Product B',
  })

  store.actions.createScenario(
    makeScenarioRun({
      id: 'scenario-a',
      businessId: businessA.id,
      productId: productA.id,
      productSnapshot: {
        id: productA.id,
        sku: productA.sku,
        name: productA.name,
      },
    }),
  )
  store.actions.createScenario(
    makeScenarioRun({
      id: 'scenario-b',
      businessId: businessB.id,
      productId: productB.id,
      productSnapshot: {
        id: productB.id,
        sku: productB.sku,
        name: productB.name,
      },
    }),
  )

  assert.throws(
    () =>
      store.actions.updateScenarioMetadata('scenario-a', {
        businessId: businessB.id,
        name: 'Hijacked',
      }),
    (error) => error.code === 'business_mismatch',
  )

  assert.throws(
    () =>
      store.actions.removeScenario('scenario-a', {
        businessId: businessB.id,
      }),
    (error) => error.code === 'business_mismatch',
  )

  assert.equal(
    store.getSnapshot().repository.scenarios.getById('scenario-a').name,
    'Extreme price scenario',
  )
})

test('product deletion preserves historical scenarios and blocks business deletion', () => {
  const { store, business, product } = createWorkspaceWithScenario()

  assert.equal(store.actions.removeProduct(product.id), true)
  assert.equal(
    store.getSnapshot().repository.products.getById(product.id),
    null,
  )
  assert.equal(
    store.getSnapshot().repository.scenarios.getByBusinessId(business.id).length,
    1,
  )

  assert.throws(
    () => store.actions.removeBusiness(business.id),
    (error) => error.code === 'business_has_records',
  )
})

test('uses a generic persistence failure message for scenario creation', () => {
  const storage = createMemoryStorage()
  const store = createWorkspaceStore({ storage })
  const business = createBusiness(store)
  const product = createProduct(store, business)
  const originalSetItem = storage.setItem

  storage.setItem = () => {
    throw new Error('quota exceeded')
  }

  try {
    assert.throws(
      () =>
        store.actions.createScenario(
          makeScenarioRun({
            businessId: business.id,
            productId: product.id,
          }),
        ),
      (error) =>
        error.code === 'storage_write_failed' &&
        /No changes were applied/.test(error.message) &&
        !/import/i.test(error.message),
    )
  } finally {
    storage.setItem = originalSetItem
  }

  assert.equal(
    store.getSnapshot().repository.scenarios.getByBusinessId(business.id).length,
    0,
  )
})

test('removes only the requested scenario', () => {
  const { store, business, product } = createWorkspaceWithScenario()

  store.actions.createScenario(
    makeScenarioRun({
      id: 'scenario-2',
      businessId: business.id,
      productId: product.id,
      name: 'Second scenario',
    }),
  )

  store.actions.removeScenario('scenario-1', { businessId: business.id })

  assert.deepEqual(
    store
      .getSnapshot()
      .repository.scenarios.getByBusinessId(business.id)
      .map((scenario) => scenario.id),
    ['scenario-2'],
  )
})

// ---------------------------------------------------------------------------
// Workspace scoping
// ---------------------------------------------------------------------------

test('exposes only active-business scenarios through the workspace', () => {
  const { businessA, businessB, productA, productB, scenarioA, scenarioB } =
    buildRepositoryFixture()
  const repository = createDataRepository({
    businesses: [businessA, businessB],
    products: [productA, productB],
    salesRecords: [],
    scenarios: [scenarioA, scenarioB],
  })

  const workspaceA = resolveWorkspace(
    `/business/${businessA.id}/scenarios`,
    repository,
  )
  const workspaceB = resolveWorkspace(
    `/business/${businessB.id}/scenarios`,
    repository,
  )

  assert.deepEqual(
    workspaceA.scenarios.map((scenario) => scenario.id),
    ['scenario-a'],
  )
  assert.deepEqual(
    workspaceB.scenarios.map((scenario) => scenario.id),
    ['scenario-b'],
  )
  assert.equal(workspaceA.products.length, 1)
  assert.equal(workspaceB.products.length, 1)
})
