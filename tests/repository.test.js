import assert from 'node:assert/strict'
import test from 'node:test'
import { DomainValidationError } from '../src/domain/errors.js'
import {
  createDataRepository,
  dataRepository,
  validateDatasetIntegrity,
} from '../src/data/repositories/index.js'
import {
  SYNTHETIC_DEMO_DATASET,
  SYNTHETIC_DEMO_NOTICE,
  seedBusinesses,
  seedProducts,
  seedSalesRecords,
} from '../src/data/seed/index.js'
import { calculateDashboardMetrics } from '../src/features/dashboard/domain/calculateDashboardMetrics.js'
import { toDashboardProducts } from '../src/features/dashboard/domain/toDashboardProducts.js'

function detailCodes(error) {
  return error instanceof DomainValidationError
    ? error.details.map((detail) => detail.code)
    : []
}

test('stores every demo business and supports lookup by ID', () => {
  const all = dataRepository.businesses.getAll()

  assert.equal(all.length, 3)
  assert.deepEqual(
    all.map((business) => business.id),
    ['northstar-supply', 'cedar-clay-studio', 'harbor-light-goods'],
  )
  assert.equal(
    dataRepository.businesses.getById('northstar-supply').name.en,
    'Northstar Supply',
  )
  assert.equal(dataRepository.businesses.getById('missing-business'), null)
  assert.equal(dataRepository.businesses.getById(null), null)
})

test('returns products only for the requested business', () => {
  const northstar = dataRepository.products.getByBusinessId('northstar-supply')
  const cedar = dataRepository.products.getByBusinessId('cedar-clay-studio')
  const harbor = dataRepository.products.getByBusinessId('harbor-light-goods')

  assert.equal(northstar.length, 8)
  assert.equal(cedar.length, 3)
  assert.equal(harbor.length, 3)
  assert.equal(
    northstar.every((product) => product.businessId === 'northstar-supply'),
    true,
  )
  assert.equal(
    cedar.every((product) => product.businessId === 'cedar-clay-studio'),
    true,
  )
  assert.equal(
    harbor.every((product) => product.businessId === 'harbor-light-goods'),
    true,
  )
  assert.equal(dataRepository.products.getById('cedar-mug-01').price.amount, 24)
  assert.equal(dataRepository.products.getById('missing-product'), null)
  assert.deepEqual(dataRepository.products.getByBusinessId('missing-business'), [])
})

test('returns sales records only for the requested business', () => {
  const northstar = dataRepository.salesRecords.getByBusinessId(
    'northstar-supply',
  )
  const cedar = dataRepository.salesRecords.getByBusinessId('cedar-clay-studio')
  const harbor = dataRepository.salesRecords.getByBusinessId(
    'harbor-light-goods',
  )

  assert.equal(northstar.length, 8)
  assert.equal(cedar.length, 3)
  assert.equal(harbor.length, 3)
  assert.equal(
    northstar.reduce((total, record) => total + record.unitsSold, 0),
    987,
  )
  assert.equal(
    cedar.reduce((total, record) => total + record.unitsSold, 0),
    191,
  )
  assert.equal(
    harbor.reduce((total, record) => total + record.unitsSold, 0),
    177,
  )
  assert.equal(
    cedar.every((record) => record.currency === 'EUR'),
    true,
  )
  assert.equal(
    harbor.every((record) => record.currency === 'CAD'),
    true,
  )
  assert.equal(dataRepository.salesRecords.getById('missing-sale'), null)
})

test('calculates isolated summaries without mixing businesses', () => {
  const northstar = dataRepository.businesses.getSummary('northstar-supply')
  const cedar = dataRepository.businesses.getSummary('cedar-clay-studio')
  const harbor = dataRepository.businesses.getSummary('harbor-light-goods')

  assert.deepEqual(
    { ...northstar, period: { ...northstar.period } },
    {
      businessId: 'northstar-supply',
      currency: 'USD',
      productCount: 8,
      salesRecordCount: 8,
      totalUnitsSold: 987,
      period: { start: '2024-01-01', end: '2024-01-31' },
    },
  )
  assert.deepEqual(
    { ...cedar, period: { ...cedar.period } },
    {
      businessId: 'cedar-clay-studio',
      currency: 'EUR',
      productCount: 3,
      salesRecordCount: 3,
      totalUnitsSold: 191,
      period: { start: '2024-01-01', end: '2024-01-31' },
    },
  )
  assert.deepEqual(
    { ...harbor, period: { ...harbor.period } },
    {
      businessId: 'harbor-light-goods',
      currency: 'CAD',
      productCount: 3,
      salesRecordCount: 3,
      totalUnitsSold: 177,
      period: { start: '2024-01-01', end: '2024-01-31' },
    },
  )
  assert.equal(dataRepository.businesses.getSummary('missing-business'), null)
})

test('identifies every seeded business as a synthetic demo fixture', () => {
  assert.match(SYNTHETIC_DEMO_NOTICE, /synthetic demo/i)

  for (const business of dataRepository.businesses.getAll()) {
    assert.equal(business.isSyntheticDemo, true)
  }

  const demoProducts = dataRepository.products
    .getAll()
    .filter((product) => product.businessId !== 'northstar-supply')

  assert.equal(demoProducts.length, 6)
  assert.equal(
    demoProducts.every(
      (product) => product.source.dataset === SYNTHETIC_DEMO_DATASET,
    ),
    true,
  )
  assert.equal(
    dataRepository.salesRecords
      .getAll()
      .every((record) => record.source.kind === 'seed'),
    true,
  )
})

test('keeps Northstar dashboard values and pricing totals unchanged', () => {
  const products = toDashboardProducts(
    dataRepository.products.getByBusinessId('northstar-supply'),
    dataRepository.salesRecords.getByBusinessId('northstar-supply'),
  )

  assert.equal(products.length, 8)
  assert.equal(products[0].id, 'tote-01')
  assert.equal(products[0].price, 28)
  assert.equal(products[0].unitCost, 9)
  assert.equal(products[0].monthlySales, 184)
  assert.deepEqual(calculateDashboardMetrics(products), {
    productCount: 8,
    monthlyUnits: 987,
    revenue: 24908,
    estimatedProfit: 16457.25,
  })
})

test('rejects duplicate record IDs', () => {
  assert.throws(
    () =>
      createDataRepository({
        businesses: [...seedBusinesses, seedBusinesses[0]],
        products: [],
        salesRecords: [],
      }),
    (error) =>
      error instanceof DomainValidationError &&
      detailCodes(error).includes('duplicate'),
  )
})

test('rejects products that reference a nonexistent business', () => {
  const orphanProduct = {
    ...seedProducts[0],
    id: 'orphan-product',
    businessId: 'missing-business',
  }

  assert.throws(
    () =>
      createDataRepository({
        businesses: seedBusinesses,
        products: [orphanProduct],
        salesRecords: [],
      }),
    (error) =>
      error instanceof DomainValidationError &&
      detailCodes(error).includes('missing_reference'),
  )
})

test('rejects sales records that reference a product from another business', () => {
  const crossBusinessSale = {
    ...seedSalesRecords[0],
    id: 'cross-business-sale',
    businessId: 'cedar-clay-studio',
    currency: 'EUR',
  }

  assert.throws(
    () =>
      createDataRepository({
        businesses: seedBusinesses,
        products: seedProducts,
        salesRecords: [crossBusinessSale],
      }),
    (error) =>
      error instanceof DomainValidationError &&
      detailCodes(error).includes('business_mismatch'),
  )
})

test('rejects products whose currency differs from the business currency', () => {
  const wrongCurrencyProduct = {
    ...seedProducts[0],
    id: 'wrong-currency-product',
    price: { amount: 28, currency: 'EUR' },
  }

  const result = validateDatasetIntegrity({
    businesses: seedBusinesses,
    products: [wrongCurrencyProduct],
    salesRecords: [],
  })

  assert.equal(result.valid, false)
  assert.equal(
    result.errors.some((error) => error.code === 'currency_mismatch'),
    true,
  )
})

test('rejects sales records with a mismatched currency', () => {
  const wrongCurrencySale = {
    ...seedSalesRecords[0],
    id: 'wrong-currency-sale',
    currency: 'EUR',
  }

  assert.throws(
    () =>
      createDataRepository({
        businesses: seedBusinesses,
        products: seedProducts,
        salesRecords: [wrongCurrencySale],
      }),
    (error) =>
      error instanceof DomainValidationError &&
      detailCodes(error).includes('currency_mismatch'),
  )
})

test('rejects sales records that reference a nonexistent product', () => {
  const orphanSale = {
    ...seedSalesRecords[0],
    id: 'orphan-sale',
    productId: 'missing-product',
  }

  const result = validateDatasetIntegrity({
    businesses: seedBusinesses,
    products: seedProducts,
    salesRecords: [orphanSale],
  })

  assert.equal(result.valid, false)
  assert.equal(
    result.errors.some((error) => error.code === 'missing_reference'),
    true,
  )
})

test('rejects records with missing or invalid required values', () => {
  const invalidProduct = {
    ...seedProducts[0],
    id: 'invalid-product',
    price: undefined,
  }

  assert.throws(
    () =>
      createDataRepository({
        businesses: seedBusinesses,
        products: [invalidProduct],
        salesRecords: [],
      }),
    DomainValidationError,
  )
})
