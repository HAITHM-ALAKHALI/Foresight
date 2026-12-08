import assert from 'node:assert/strict'
import test from 'node:test'
import {
  WORKSPACE_DATA_SCHEMA_VERSION,
  WORKSPACE_DATA_STORAGE_KEY,
  serializeUserData,
} from '../src/data/persistence/localDataPersistence.js'
import { createWorkspaceStore } from '../src/data/store/createWorkspaceStore.js'
import {
  buildBusinessEntity,
  buildProductEntity,
  buildSalesRecordEntity,
  createBusinessFormValues,
  createProductFormValues,
  createSalesRecordFormValues,
} from '../src/features/management/entityFactory.js'
import { resolveFeedbackMessage } from '../src/features/management/formErrors.js'
import { translate } from '../src/i18n/index.js'

const STORAGE_KEY = WORKSPACE_DATA_STORAGE_KEY

function createMemoryStorage(initialEntries = {}) {
  const data = new Map(Object.entries(initialEntries))

  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null
    },
    setItem(key, value) {
      data.set(key, String(value))
    },
    removeItem(key) {
      data.delete(key)
    },
    has(key) {
      return data.has(key)
    },
    readJson(key) {
      const raw = data.get(key)
      return raw === undefined ? null : JSON.parse(raw)
    },
  }
}

function createBusiness(store, overrides = {}) {
  const result = buildBusinessEntity(
    {
      nameEn: 'Atlas Goods',
      nameAr: 'بضائع أطلس',
      baseCurrency: 'USD',
      location: 'Amman, Jordan',
      ownerName: 'Sam Rivera',
      ...overrides,
    },
    { existingIds: new Set(store.getSnapshot().repository.businesses.getAll().map((b) => b.id)) },
  )

  assert.equal(result.valid, true, JSON.stringify(result.errors))
  return store.actions.createBusiness(result.entity)
}

function createProduct(store, business, overrides = {}) {
  const result = buildProductEntity(
    {
      sku: 'ATL-100',
      nameEn: 'Canvas Tote',
      nameAr: 'حقيبة قماشية',
      categoryEn: 'Bags',
      categoryAr: 'حقائب',
      price: '32',
      unitCost: '11',
      suggestedPrice: '',
      priceElasticity: '-1.2',
      ...overrides,
    },
    {
      business,
      existingIds: new Set(
        store.getSnapshot().repository.products.getAll().map((p) => p.id),
      ),
    },
  )

  assert.equal(result.valid, true, JSON.stringify(result.errors))
  return store.actions.createProduct(result.entity)
}

function createSale(store, business, product, overrides = {}) {
  const result = buildSalesRecordEntity(
    {
      productId: product.id,
      periodStart: '2026-01-01',
      periodEnd: '2026-01-31',
      granularity: 'month',
      unitsSold: '40',
      returnsUnits: '2',
      ...overrides,
    },
    {
      business,
      products: store.getSnapshot().repository.products.getByBusinessId(business.id),
      existingIds: new Set(
        store
          .getSnapshot()
          .repository.salesRecords.getAll()
          .map((record) => record.id),
      ),
    },
  )

  assert.equal(result.valid, true, JSON.stringify(result.errors))
  return store.actions.createSalesRecord(result.entity)
}

test('starts without storage and keeps seed data available', () => {
  const store = createWorkspaceStore()
  const snapshot = store.getSnapshot()

  assert.equal(snapshot.loadStatus, 'unavailable')
  assert.equal(snapshot.canManageData, true)
  assert.equal(snapshot.storageAvailable, false)
  assert.equal(snapshot.repository.businesses.getAll().length, 3)
  assert.equal(snapshot.repository.products.getAll().length, 14)
  assert.equal(snapshot.repository.salesRecords.getAll().length, 14)
})

test('creates a user business and persists only user records', () => {
  const storage = createMemoryStorage()
  const store = createWorkspaceStore({ storage })

  const business = createBusiness(store)

  assert.equal(business.isSyntheticDemo, false)
  assert.equal(business.baseCurrency, 'USD')
  assert.equal(business.createdAt, business.updatedAt)

  const snapshot = store.getSnapshot()
  assert.equal(snapshot.repository.businesses.getAll().length, 4)
  assert.equal(snapshot.repository.businesses.getById(business.id), business)

  const stored = storage.readJson(STORAGE_KEY)
  assert.equal(stored.schemaVersion, WORKSPACE_DATA_SCHEMA_VERSION)
  assert.deepEqual(
    stored.businesses.map((record) => record.id),
    [business.id],
  )
  assert.equal(stored.products.length, 0)
  assert.equal(stored.salesRecords.length, 0)
})

test('updates a user business without changing its creation timestamp', async () => {
  const store = createWorkspaceStore({ storage: createMemoryStorage() })
  const business = createBusiness(store)
  const originalCreatedAt = business.createdAt

  await new Promise((resolve) => setTimeout(resolve, 5))

  const result = buildBusinessEntity(
    {
      ...createBusinessFormValues(business),
      nameEn: 'Atlas Goods & Co',
      baseCurrency: 'EUR',
    },
    { existing: business, existingIds: new Set(['atlas-goods']) },
  )

  assert.equal(result.valid, true, JSON.stringify(result.errors))

  const updated = store.actions.updateBusiness(business.id, result.entity)

  assert.equal(updated.id, business.id)
  assert.equal(updated.name.en, 'Atlas Goods & Co')
  assert.equal(updated.baseCurrency, 'EUR')
  assert.equal(updated.createdAt, originalCreatedAt)
  assert.equal(updated.isSyntheticDemo, false)
})

test('blocks changing base currency once records exist', () => {
  const store = createWorkspaceStore({ storage: createMemoryStorage() })
  const business = createBusiness(store)
  createProduct(store, business)

  const result = buildBusinessEntity(
    { ...createBusinessFormValues(business), baseCurrency: 'EUR' },
    { existing: business, existingIds: new Set([business.id]) },
  )

  assert.equal(result.valid, true)

  assert.throws(
    () => store.actions.updateBusiness(business.id, result.entity),
    (error) => error.code === 'currency_change_blocked',
  )
  assert.equal(
    store.getSnapshot().repository.businesses.getById(business.id).baseCurrency,
    'USD',
  )
})

test('keeps products and sales isolated to their business', () => {
  const store = createWorkspaceStore({ storage: createMemoryStorage() })
  const businessA = createBusiness(store)
  const businessB = createBusiness(store, { nameEn: 'Borealis Supply' })
  const productA = createProduct(store, businessA)

  assert.equal(productA.businessId, businessA.id)
  assert.equal(
    store.getSnapshot().repository.products.getByBusinessId(businessB.id).length,
    0,
  )

  const crossBusinessProduct = buildProductEntity(
    {
      sku: 'BOR-1',
      nameEn: 'Cross product',
      nameAr: '',
      categoryEn: '',
      categoryAr: '',
      price: '5',
      unitCost: '1',
      suggestedPrice: '',
      priceElasticity: '',
    },
    { business: businessB, existingIds: new Set() },
  )

  assert.equal(crossBusinessProduct.valid, true)
  assert.throws(
    () =>
      store.actions.updateProduct(productA.id, {
        ...crossBusinessProduct.entity,
        id: productA.id,
      }),
    (error) => error.code === 'business_mismatch',
  )

  const crossBusinessSale = buildSalesRecordEntity(
    {
      productId: productA.id,
      periodStart: '2026-01-01',
      periodEnd: '2026-01-31',
      granularity: 'month',
      unitsSold: '5',
      returnsUnits: '',
    },
    {
      business: businessB,
      products: store.getSnapshot().repository.products.getAll(),
      existingIds: new Set(),
    },
  )

  assert.equal(crossBusinessSale.valid, false)
  assert.ok(
    crossBusinessSale.errors.some((error) => error.code === 'business_mismatch'),
  )
  assert.throws(
    () =>
      store.actions.createSalesRecord({
        ...crossBusinessSale.entity,
        id: 'sale-cross',
        productId: productA.id,
      }),
    (error) =>
      error.code === 'business_mismatch' ||
      error.code === 'missing_reference',
  )
  assert.equal(
    store.getSnapshot().repository.salesRecords.getByBusinessId(businessB.id)
      .length,
    0,
  )
})

test('rejects invalid business input before it reaches the repository', () => {
  const storage = createMemoryStorage()
  const store = createWorkspaceStore({ storage })
  const before = store.getSnapshot().repository.businesses.getAll().length

  const missingName = buildBusinessEntity(
    { nameEn: '', nameAr: '', baseCurrency: 'USD', location: '', ownerName: '' },
    { existingIds: new Set() },
  )
  assert.equal(missingName.valid, false)
  assert.ok(missingName.errors.some((error) => error.field === 'name.en'))

  const badCurrency = buildBusinessEntity(
    {
      nameEn: 'Bad Currency',
      nameAr: '',
      baseCurrency: 'DOLLARS',
      location: '',
      ownerName: '',
    },
    { existingIds: new Set() },
  )
  assert.equal(badCurrency.valid, false)
  assert.ok(badCurrency.errors.some((error) => error.field === 'baseCurrency'))

  assert.equal(
    store.getSnapshot().repository.businesses.getAll().length,
    before,
  )
  assert.equal(storage.has(STORAGE_KEY), false)
})

test('rejects invalid product and sales values', () => {
  const store = createWorkspaceStore({ storage: createMemoryStorage() })
  const business = createBusiness(store)

  const missingSku = buildProductEntity(
    {
      sku: '',
      nameEn: 'No SKU',
      nameAr: '',
      categoryEn: '',
      categoryAr: '',
      price: '10',
      unitCost: '2',
      suggestedPrice: '',
      priceElasticity: '',
    },
    { business, existingIds: new Set() },
  )
  assert.equal(missingSku.valid, false)
  assert.ok(missingSku.errors.some((error) => error.field === 'sku'))

  const negativeCost = buildProductEntity(
    {
      sku: 'NEG-1',
      nameEn: 'Negative cost',
      nameAr: '',
      categoryEn: '',
      categoryAr: '',
      price: '10',
      unitCost: '-1',
      suggestedPrice: '',
      priceElasticity: '',
    },
    { business, existingIds: new Set() },
  )
  assert.equal(negativeCost.valid, false)
  assert.ok(negativeCost.errors.some((error) => error.field === 'unitCost.amount'))

  const missingProduct = buildSalesRecordEntity(
    {
      productId: '',
      periodStart: '2026-01-01',
      periodEnd: '2026-01-31',
      granularity: 'month',
      unitsSold: '10',
      returnsUnits: '',
    },
    { business, products: [], existingIds: new Set() },
  )
  assert.equal(missingProduct.valid, false)
  assert.ok(missingProduct.errors.some((error) => error.field === 'productId'))

  const reversedDates = buildSalesRecordEntity(
    {
      productId: createProduct(store, business).id,
      periodStart: '2026-02-01',
      periodEnd: '2026-01-01',
      granularity: 'month',
      unitsSold: '10',
      returnsUnits: '',
    },
    {
      business,
      products: store.getSnapshot().repository.products.getByBusinessId(business.id),
      existingIds: new Set(),
    },
  )
  assert.equal(reversedDates.valid, false)

  assert.equal(
    store.getSnapshot().repository.products.getByBusinessId(business.id).length,
    1,
  )
  assert.equal(
    store.getSnapshot().repository.salesRecords.getByBusinessId(business.id)
      .length,
    0,
  )
})

test('requires a finite negative supplied price elasticity', () => {
  const store = createWorkspaceStore({ storage: createMemoryStorage() })
  const business = createBusiness(store)
  const baseValues = {
    sku: 'ELASTIC-1',
    nameEn: 'Elasticity product',
    nameAr: '',
    categoryEn: '',
    categoryAr: '',
    price: '10',
    unitCost: '4',
    suggestedPrice: '',
  }

  function build(priceElasticity) {
    return buildProductEntity(
      { ...baseValues, priceElasticity },
      { business, existingIds: new Set() },
    )
  }

  for (const invalid of ['23', '0']) {
    const result = build(invalid)
    assert.equal(result.valid, false, `${invalid} must be rejected`)
    assert.ok(
      result.errors.some((error) => error.code === 'invalid_elasticity'),
      `${invalid} must report invalid_elasticity`,
    )
  }

  for (const valid of ['-1.2', '-0.01', '']) {
    assert.equal(build(valid).valid, true, `${valid} must be accepted`)
  }

  const nonFinite = build('not-a-number')
  assert.equal(nonFinite.valid, false)
  assert.ok(
    nonFinite.errors.some((error) => error.field === 'priceElasticity'),
  )
})

test('prevents deleting records that still have references', () => {
  const store = createWorkspaceStore({ storage: createMemoryStorage() })
  const business = createBusiness(store)
  const product = createProduct(store, business)
  const sale = createSale(store, business, product)

  assert.throws(
    () => store.actions.removeProduct(product.id),
    (error) => error.code === 'product_has_sales',
  )
  assert.throws(
    () => store.actions.removeBusiness(business.id),
    (error) => error.code === 'business_has_records',
  )

  store.actions.removeSalesRecord(sale.id)
  store.actions.removeProduct(product.id)
  store.actions.removeBusiness(business.id)

  assert.equal(store.getSnapshot().repository.businesses.getById(business.id), null)
  assert.deepEqual(
    store
      .getSnapshot()
      .repository.businesses.getAll()
      .map((record) => record.id),
    ['northstar-supply', 'cedar-clay-studio', 'harbor-light-goods'],
  )
})

test('keeps demo businesses and their records read-only', () => {
  const store = createWorkspaceStore({ storage: createMemoryStorage() })
  const northstar = store.getSnapshot().repository.businesses.getById('northstar-supply')

  assert.throws(
    () => store.actions.removeBusiness('northstar-supply'),
    (error) => error.code === 'seed_record_immutable',
  )
  assert.throws(
    () => store.actions.updateBusiness('northstar-supply', northstar),
    (error) => error.code === 'seed_record_immutable',
  )
  assert.throws(
    () =>
      store.actions.createProduct({
        ...buildProductEntity(
          {
            sku: 'X-1',
            nameEn: 'Demo product',
            nameAr: '',
            categoryEn: '',
            categoryAr: '',
            price: '5',
            unitCost: '1',
            suggestedPrice: '',
            priceElasticity: '',
          },
          { business: northstar, existingIds: new Set() },
        ).entity,
      }),
    (error) => error.code === 'seed_business_locked',
  )

  const products = store.getSnapshot().repository.products.getByBusinessId(
    'northstar-supply',
  )
  assert.equal(products.length, 8)
  assert.ok(products.every((product) => product.source.kind === 'seed'))
})

test('restores user data from storage and preserves demo data', () => {
  const storage = createMemoryStorage()
  const firstStore = createWorkspaceStore({ storage })
  const business = createBusiness(firstStore)
  const product = createProduct(firstStore, business)
  createSale(firstStore, business, product)

  const secondStore = createWorkspaceStore({ storage })
  const snapshot = secondStore.getSnapshot()

  assert.equal(snapshot.loadStatus, 'ready')
  assert.equal(snapshot.repository.businesses.getAll().length, 4)
  assert.equal(
    snapshot.repository.businesses.getById(business.id)?.name.en,
    'Atlas Goods',
  )
  assert.equal(
    snapshot.repository.products.getByBusinessId(business.id).length,
    1,
  )
  assert.equal(
    snapshot.repository.salesRecords.getByBusinessId(business.id).length,
    1,
  )
  assert.equal(
    snapshot.repository.products.getByBusinessId('northstar-supply').length,
    8,
  )
})

test('locks edits when saved data is corrupted and can reset it', () => {
  const storage = createMemoryStorage({
    [STORAGE_KEY]: '{ this is not json',
  })
  const store = createWorkspaceStore({ storage })

  assert.equal(store.getSnapshot().loadStatus, 'corrupt')
  assert.equal(store.getSnapshot().canManageData, false)
  assert.throws(
    () =>
      store.actions.createBusiness(
        buildBusinessEntity(
          {
            nameEn: 'Blocked',
            nameAr: '',
            baseCurrency: 'USD',
            location: '',
            ownerName: '',
          },
          { existingIds: new Set() },
        ).entity,
      ),
    (error) => error.code === 'storage_locked',
  )

  store.resetLocalData()
  assert.equal(store.getSnapshot().loadStatus, 'ready')
  assert.equal(store.getSnapshot().canManageData, true)
  assert.equal(store.getSnapshot().repository.businesses.getAll().length, 3)
  assert.equal(storage.has(STORAGE_KEY), false)
})

test('rejects data from an incompatible schema version instead of discarding it', () => {
  const rawValue = JSON.stringify({
    schemaVersion: WORKSPACE_DATA_SCHEMA_VERSION + 5,
    businesses: [],
    products: [],
    salesRecords: [],
  })
  const storage = createMemoryStorage({ [STORAGE_KEY]: rawValue })
  const store = createWorkspaceStore({ storage })

  assert.equal(store.getSnapshot().loadStatus, 'incompatible')
  assert.equal(store.getSnapshot().canManageData, false)
  assert.equal(storage.getItem(STORAGE_KEY), rawValue)
})

test('rejects tampered user records that reference demo businesses', () => {
  const business = buildBusinessEntity(
    {
      nameEn: 'Tampered',
      nameAr: '',
      baseCurrency: 'USD',
      location: '',
      ownerName: '',
    },
    { existingIds: new Set() },
  ).entity
  const product = buildProductEntity(
    {
      sku: 'TAM-1',
      nameEn: 'Tampered product',
      nameAr: '',
      categoryEn: '',
      categoryAr: '',
      price: '10',
      unitCost: '2',
      suggestedPrice: '',
      priceElasticity: '',
    },
    { business, existingIds: new Set() },
  ).entity

  const storage = createMemoryStorage({
    [STORAGE_KEY]: serializeUserData({
      businesses: [business],
      products: [{ ...product, businessId: 'northstar-supply' }],
      salesRecords: [],
    }),
  })
  const store = createWorkspaceStore({ storage })

  assert.equal(store.getSnapshot().loadStatus, 'corrupt')
  assert.equal(store.getSnapshot().canManageData, false)
  assert.equal(
    store.getSnapshot().repository.products.getByBusinessId('northstar-supply')
      .length,
    8,
  )
})

test('form value helpers round-trip existing records', () => {
  const store = createWorkspaceStore({ storage: createMemoryStorage() })
  const business = createBusiness(store)
  const product = createProduct(store, business)
  const sale = createSale(store, business, product)

  const businessValues = createBusinessFormValues(business)
  assert.equal(businessValues.nameEn, 'Atlas Goods')
  assert.equal(businessValues.baseCurrency, 'USD')

  const productValues = createProductFormValues(product)
  assert.equal(productValues.sku, 'ATL-100')
  assert.equal(productValues.price, '32')
  assert.equal(productValues.unitCost, '11')

  const saleValues = createSalesRecordFormValues(sale)
  assert.equal(saleValues.productId, product.id)
  assert.equal(saleValues.periodStart, '2026-01-01')
  assert.equal(saleValues.unitsSold, '40')
})

function translatorFor(language) {
  return (key, params, fallback) => translate(language, key, params, fallback)
}

test('save feedback stays in the language active when it is rendered', () => {
  const feedback = {
    type: 'success',
    messageKey: 'management.common.successUpdated',
  }

  assert.equal(resolveFeedbackMessage(feedback, translatorFor('en')), 'Changes saved.')
  assert.equal(
    resolveFeedbackMessage(feedback, translatorFor('ar')),
    'تم حفظ التغييرات.',
  )
})

test('create, update, and delete success feedback use existing translations', () => {
  const cases = [
    ['management.common.successCreated', 'Created successfully.', 'تم الإنشاء بنجاح.'],
    ['management.common.successUpdated', 'Changes saved.', 'تم حفظ التغييرات.'],
    ['management.common.successDeleted', 'Deleted successfully.', 'تم الحذف بنجاح.'],
  ]

  for (const [messageKey, english, arabic] of cases) {
    const feedback = { type: 'success', messageKey }

    assert.equal(resolveFeedbackMessage(feedback, translatorFor('en')), english)
    assert.equal(resolveFeedbackMessage(feedback, translatorFor('ar')), arabic)
  }
})

test('store error feedback re-resolves instead of storing translated text', () => {
  const feedback = {
    type: 'error',
    error: { code: 'storage_write_failed' },
  }

  assert.equal(
    resolveFeedbackMessage(feedback, translatorFor('en')),
    'Changes could not be saved to local storage.',
  )
  assert.equal(
    resolveFeedbackMessage(feedback, translatorFor('ar')),
    'تعذّر حفظ التغييرات في التخزين المحلي.',
  )
})
