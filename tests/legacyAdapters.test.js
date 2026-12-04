import assert from 'node:assert/strict'
import test from 'node:test'
import { demonstrationScenario, products } from '../src/data/products.js'
import { store } from '../src/data/store.js'
import {
  adaptLegacyBenchmark,
  adaptLegacyBusiness,
  adaptLegacyCatalogProduct,
  adaptLegacyProducts,
  adaptLegacySalesRecord,
  adaptLegacySalesRecords,
  isBenchmarkProduct,
} from '../src/data/adapters/index.js'
import {
  assertBusiness,
  assertProduct,
  assertSalesRecord,
  validateProduct,
  validateSalesRecord,
} from '../src/domain/index.js'

test('adapts the legacy store into a valid business without changing identity or currency', () => {
  const business = adaptLegacyBusiness(store)

  assert.equal(assertBusiness(business), business)
  assert.equal(business.id, store.id)
  assert.equal(business.slug, store.id)
  assert.equal(business.name.en, store.name)
  assert.equal(business.name.ar.length > 0, true)
  assert.equal(business.baseCurrency, 'USD')
  assert.equal(business.profile.ownerName, store.owner.name)
  assert.equal(business.profile.location.label, store.location)
})

test('adapts every catalog product and preserves IDs, prices, costs, and sales', () => {
  const business = adaptLegacyBusiness(store)
  const adapted = adaptLegacyProducts(products, business)

  assert.equal(adapted.length, products.length)

  adapted.forEach((product, index) => {
    const legacy = products[index]

    assert.equal(assertProduct(product), product)
    assert.equal(product.id, legacy.id)
    assert.equal(product.businessId, business.id)
    assert.equal(product.scope, 'business')
    assert.equal(product.sku, legacy.sku)
    assert.equal(product.name.en, legacy.name)
    assert.equal(product.category.en, legacy.category)
    assert.equal(product.price.amount, legacy.price)
    assert.equal(product.price.currency, 'USD')
    assert.equal(product.unitCost.amount, legacy.unitCost)
    assert.equal(product.unitCost.currency, 'USD')
    assert.equal(product.suggestedPrice.amount, legacy.suggestedPrice)
    assert.equal(product.priceElasticity, legacy.priceElasticity)
    assert.equal(product.visual.tone, legacy.tone)
    assert.equal(product.visual.monogram, legacy.monogram)
  })

  assert.equal(isBenchmarkProduct(adapted[0]), false)
})

test('keeps the Coffee benchmark as separate YER data with no conversion', () => {
  const benchmark = adaptLegacyBenchmark(demonstrationScenario)

  assert.equal(assertProduct(benchmark), benchmark)
  assert.equal(benchmark.id, demonstrationScenario.id)
  assert.equal(benchmark.scope, 'benchmark')
  assert.equal(benchmark.businessId, null)
  assert.equal(benchmark.price.amount, 1000)
  assert.equal(benchmark.price.currency, 'YER')
  assert.equal(benchmark.unitCost.amount, 600)
  assert.equal(benchmark.unitCost.currency, 'YER')
  assert.equal(benchmark.suggestedPrice.amount, 1200)
  assert.equal(benchmark.suggestedPrice.currency, 'YER')
  assert.equal(benchmark.priceElasticity, -1.2)
  assert.equal(isBenchmarkProduct(benchmark), true)

  const businessProducts = adaptLegacyProducts(
    products,
    adaptLegacyBusiness(store),
  )
  assert.equal(businessProducts.every((product) => product.price.currency === 'USD'), true)
  assert.equal(businessProducts.some((product) => product.price.currency === 'YER'), false)
})

test('rejects mixing a benchmark currency into catalog product adaptation', () => {
  const business = adaptLegacyBusiness(store)
  const legacyProduct = { ...products[0], currency: 'YER' }

  assert.throws(
    () => adaptLegacyCatalogProduct(legacyProduct, business),
    RangeError,
  )
})

test('adapts monthly legacy sales into valid monthly sales records', () => {
  const business = adaptLegacyBusiness(store)
  const records = adaptLegacySalesRecords(products, business)

  assert.equal(records.length, products.length)

  records.forEach((record, index) => {
    const legacy = products[index]

    assert.equal(assertSalesRecord(record), record)
    assert.equal(record.businessId, business.id)
    assert.equal(record.productId, legacy.id)
    assert.equal(record.unitsSold, legacy.monthlySales)
    assert.equal(record.currency, 'USD')
    assert.equal(record.period.start, '2024-01-01')
    assert.equal(record.period.end, '2024-01-31')
    assert.equal(record.period.granularity, 'month')
    assert.equal(record.source.kind, 'seed')
  })
})

test('allows a caller to supply a deterministic reference period', () => {
  const business = adaptLegacyBusiness(store)
  const record = adaptLegacySalesRecord(products[0], business, {
    period: {
      start: '2025-03-01',
      end: '2025-03-31',
      granularity: 'month',
    },
  })

  assert.equal(validateSalesRecord(record).valid, true)
  assert.equal(record.period.start, '2025-03-01')
  assert.equal(record.id, `sales-${business.id}-${products[0].id}-2025-03-01`)
})

test('adapters do not mutate the legacy source objects', () => {
  const productSnapshot = structuredClone(products[0])
  const benchmarkSnapshot = structuredClone(demonstrationScenario)
  const business = adaptLegacyBusiness(store)

  adaptLegacyProducts(products, business)
  adaptLegacyBenchmark(demonstrationScenario)

  assert.deepEqual(products[0], productSnapshot)
  assert.deepEqual(demonstrationScenario, benchmarkSnapshot)
})

test('exposes the adapted benchmark as a valid domain product without a business', () => {
  const benchmark = adaptLegacyBenchmark(demonstrationScenario)
  const result = validateProduct(benchmark)

  assert.equal(result.valid, true)
  assert.equal(benchmark.businessId, null)
})
