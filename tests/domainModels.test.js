import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DomainValidationError,
  assertBusiness,
  assertProduct,
  assertSalesRecord,
  assertScenario,
  validateBusiness,
  validateProduct,
  validateSalesRecord,
  validateScenario,
} from '../src/domain/index.js'

const TIMESTAMP = '2025-01-01T00:00:00.000Z'

function createBusiness(overrides = {}) {
  return {
    id: 'business-01',
    slug: 'business-01',
    name: { en: 'Northstar Supply', ar: 'مؤونة نورث ستار' },
    type: 'retail',
    status: 'active',
    baseCurrency: 'USD',
    defaultLocale: 'en',
    timezone: 'America/Los_Angeles',
    profile: {
      legalName: 'Northstar Supply',
      location: { label: 'Portland, Oregon' },
      ownerName: 'Alex Morgan',
    },
    settings: {
      fiscalYearStartMonth: 1,
      defaultSalesGranularity: 'month',
    },
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    schemaVersion: 1,
    ...overrides,
  }
}

function createProduct(overrides = {}) {
  return {
    id: 'product-01',
    businessId: 'business-01',
    scope: 'business',
    sku: 'SKU-01',
    name: { en: 'Woven Tote', ar: 'حقيبة منسوجة' },
    category: { en: 'Bags', ar: 'حقائب' },
    status: 'active',
    price: { amount: 28, currency: 'USD' },
    unitCost: { amount: 9, currency: 'USD' },
    suggestedPrice: { amount: 32, currency: 'USD' },
    priceElasticity: -1.2,
    visual: { tone: 'sage', monogram: 'WT' },
    source: { kind: 'seed' },
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    schemaVersion: 1,
    ...overrides,
  }
}

function createSalesRecord(overrides = {}) {
  return {
    id: 'sales-01',
    businessId: 'business-01',
    productId: 'product-01',
    period: {
      start: '2025-01-01',
      end: '2025-01-31',
      granularity: 'month',
    },
    unitsSold: 184,
    currency: 'USD',
    source: { kind: 'seed' },
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    schemaVersion: 1,
    ...overrides,
  }
}

function createScenario(overrides = {}) {
  return {
    id: 'scenario-01',
    businessId: 'business-01',
    name: 'Raise tote price',
    engine: {
      id: 'pricing.constant-elasticity',
      version: '1.0.0',
    },
    scope: {
      type: 'product',
      productIds: ['product-01'],
    },
    inputs: {
      proposedPrice: 32,
    },
    currency: 'USD',
    status: 'draft',
    tags: ['pricing'],
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    schemaVersion: 1,
    ...overrides,
  }
}

test('valid business, product, sales record, and scenario pass validation', () => {
  assert.equal(validateBusiness(createBusiness()).valid, true)
  assert.equal(validateProduct(createProduct()).valid, true)
  assert.equal(validateSalesRecord(createSalesRecord()).valid, true)
  assert.equal(validateScenario(createScenario()).valid, true)
})

test('assert helpers return the entity and throw DomainValidationError on invalid data', () => {
  const business = createBusiness()
  assert.equal(assertBusiness(business), business)

  assert.throws(
    () => assertBusiness(createBusiness({ id: '' })),
    (error) => {
      assert.ok(error instanceof DomainValidationError)
      assert.equal(error.code, 'DOMAIN_VALIDATION')
      assert.equal(error.details.some((detail) => detail.field === 'id'), true)
      return true
    },
  )

  assert.throws(() => assertProduct(createProduct({ status: 'unknown' })), DomainValidationError)
  assert.throws(
    () => assertSalesRecord(createSalesRecord({ unitsSold: -1 })),
    DomainValidationError,
  )
  assert.throws(
    () => assertScenario(createScenario({ status: 'running' })),
    DomainValidationError,
  )
})

test('business validation rejects malformed identity, currency, locale, and metadata', () => {
  const invalid = createBusiness({
    id: '',
    baseCurrency: 'usd',
    defaultLocale: 'fr',
    status: 'paused',
    timezone: '',
    createdAt: 'not-a-date',
    schemaVersion: 0,
    profile: { location: 'Portland' },
    settings: { fiscalYearStartMonth: 13 },
  })

  const result = validateBusiness(invalid)
  assert.equal(result.valid, false)

  const fields = result.errors.map((error) => error.field)
  for (const field of [
    'id',
    'baseCurrency',
    'defaultLocale',
    'status',
    'timezone',
    'createdAt',
    'schemaVersion',
    'profile.location',
    'settings.fiscalYearStartMonth',
  ]) {
    assert.ok(fields.includes(field), `expected an error for ${field}`)
  }
})

test('product validation separates business and benchmark scopes', () => {
  const benchmark = createProduct({
    scope: 'benchmark',
    businessId: null,
    price: { amount: 1000, currency: 'YER' },
    unitCost: { amount: 600, currency: 'YER' },
    suggestedPrice: { amount: 1200, currency: 'YER' },
  })

  assert.equal(validateProduct(benchmark).valid, true)

  const missingBusiness = validateProduct(createProduct({ scope: 'business', businessId: '' }))
  assert.equal(missingBusiness.valid, false)
  assert.ok(
    missingBusiness.errors.some((error) => error.field === 'businessId'),
  )

  const invalidBusinessId = validateProduct(
    createProduct({ scope: 'benchmark', businessId: 'business-01' }),
  )
  assert.equal(invalidBusinessId.valid, false)
  assert.ok(
    invalidBusinessId.errors.some((error) => error.field === 'businessId'),
  )
})

test('product validation rejects invalid money, elasticity, and import provenance', () => {
  const invalid = createProduct({
    price: { amount: 0, currency: 'USD' },
    unitCost: { amount: -1, currency: 'USD' },
    suggestedPrice: { amount: 32, currency: 'usd' },
    priceElasticity: 'elastic',
    source: { kind: 'import' },
  })

  const result = validateProduct(invalid)
  assert.equal(result.valid, false)

  const fields = result.errors.map((error) => error.field)
  for (const field of [
    'price.amount',
    'unitCost.amount',
    'suggestedPrice.currency',
    'priceElasticity',
    'source.importBatchId',
  ]) {
    assert.ok(fields.includes(field), `expected an error for ${field}`)
  }
})

test('sales validation enforces periods, currencies, and import provenance', () => {
  const invalidPeriod = validateSalesRecord(
    createSalesRecord({
      period: {
        start: '2025-02-01',
        end: '2025-01-01',
        granularity: 'month',
      },
    }),
  )
  assert.equal(invalidPeriod.valid, false)
  assert.ok(invalidPeriod.errors.some((error) => error.field === 'period'))

  const invalidRevenue = validateSalesRecord(
    createSalesRecord({
      recordedRevenue: { amount: 5000, currency: 'YER' },
    }),
  )
  assert.equal(invalidRevenue.valid, false)
  assert.ok(
    invalidRevenue.errors.some(
      (error) => error.field === 'recordedRevenue.currency',
    ),
  )

  const missingImport = validateSalesRecord(
    createSalesRecord({ source: { kind: 'csv' } }),
  )
  assert.equal(missingImport.valid, false)
  assert.ok(
    missingImport.errors.some((error) => error.field === 'source.importBatchId'),
  )

  const negativeUnits = validateSalesRecord(createSalesRecord({ unitsSold: -1 }))
  assert.equal(negativeUnits.valid, false)
  assert.ok(negativeUnits.errors.some((error) => error.field === 'unitsSold'))
})

test('scenario validation requires an engine, scope, inputs, and status', () => {
  const invalid = createScenario({
    engine: { id: '', version: '' },
    scope: { type: 'product', productIds: [] },
    inputs: [],
    status: 'running',
    tags: ['pricing', 42],
  })

  const result = validateScenario(invalid)
  assert.equal(result.valid, false)

  const fields = result.errors.map((error) => error.field)
  for (const field of [
    'engine.id',
    'engine.version',
    'scope.productIds',
    'inputs',
    'status',
    'tags[1]',
  ]) {
    assert.ok(fields.includes(field), `expected an error for ${field}`)
  }
})

test('scenario validation supports non-product scopes without product IDs', () => {
  const businessScenario = createScenario({
    scope: { type: 'business' },
  })

  assert.equal(validateScenario(businessScenario).valid, true)
})
