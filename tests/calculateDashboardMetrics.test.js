import assert from 'node:assert/strict'
import test from 'node:test'
import { calculateDashboardMetrics } from '../src/features/dashboard/domain/calculateDashboardMetrics.js'
import { products as demoProducts } from '../src/data/products.js'

test('calculates product count, monthly units, revenue, and gross product profit', () => {
  const products = [
    { price: 12.5, unitCost: 4, monthlySales: 3 },
    { price: 8.25, unitCost: 1.75, monthlySales: 2 },
  ]

  assert.deepEqual(calculateDashboardMetrics(products), {
    productCount: 2,
    monthlyUnits: 5,
    revenue: 54,
    estimatedProfit: 38.5,
  })
})

test('derives the displayed overview from the fictional product catalog', () => {
  assert.deepEqual(calculateDashboardMetrics(demoProducts), {
    productCount: 8,
    monthlyUnits: 987,
    revenue: 24908,
    estimatedProfit: 16457.25,
  })
})

test('returns zero totals for an empty catalog', () => {
  assert.deepEqual(calculateDashboardMetrics([]), {
    productCount: 0,
    monthlyUnits: 0,
    revenue: 0,
    estimatedProfit: 0,
  })
})

test('supports fractional average monthly sales and loss-making products', () => {
  assert.deepEqual(
    calculateDashboardMetrics([{ price: 5, unitCost: 8, monthlySales: 1.5 }]),
    {
      productCount: 1,
      monthlyUnits: 1.5,
      revenue: 7.5,
      estimatedProfit: -4.5,
    },
  )
})

test('rejects a non-array catalog and invalid product records', () => {
  assert.throws(() => calculateDashboardMetrics(null), TypeError)
  assert.throws(() => calculateDashboardMetrics([null]), TypeError)
})

test('rejects missing, non-finite, non-numeric, and negative amounts for each field', () => {
  const fields = ['price', 'unitCost', 'monthlySales']

  for (const field of fields) {
    for (const invalidValue of [undefined, '10', Number.NaN, Infinity]) {
      const product = { price: 1, unitCost: 1, monthlySales: 1, [field]: invalidValue }
      assert.throws(() => calculateDashboardMetrics([product]), TypeError)
    }

    const product = { price: 1, unitCost: 1, monthlySales: 1, [field]: -1 }
    assert.throws(() => calculateDashboardMetrics([product]), RangeError)
  }
})

test('rejects aggregates that overflow the supported numeric range', () => {
  assert.throws(
    () =>
      calculateDashboardMetrics([
        { price: Number.MAX_VALUE, unitCost: 0, monthlySales: 2 },
      ]),
    RangeError,
  )
})
