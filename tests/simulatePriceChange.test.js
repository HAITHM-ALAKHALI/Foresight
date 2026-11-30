import assert from 'node:assert/strict'
import test from 'node:test'
import { demonstrationScenario, products } from '../src/data/products.js'
import {
  calculateScenarioMetrics,
  evaluatePriceSimulation,
  simulatePriceChange,
} from '../src/features/simulation/domain/simulatePriceChange.js'
import {
  formatPercentage,
  formatQuantity,
  formatSignedQuantity,
} from '../src/utils/formatSimulationMetrics.js'

test('calculates the Coffee reference demonstration scenario (1,000 YER -> 1,200 YER)', () => {
  const result = simulatePriceChange({
    currentPrice: demonstrationScenario.price,
    unitCost: demonstrationScenario.unitCost,
    currentQuantity: demonstrationScenario.monthlySales,
    proposedPrice: demonstrationScenario.suggestedPrice,
    priceElasticity: demonstrationScenario.priceElasticity,
  })

  // Current scenario baseline: 50 units, 50,000 YER revenue, 30,000 YER cost, 20,000 YER profit
  assert.deepEqual(result.current, {
    price: 1000,
    unitCost: 600,
    quantity: 50,
    revenue: 50000,
    totalCost: 30000,
    grossProfit: 20000,
    profitMargin: 40,
  })

  // Proposed scenario preserves full decimal precision during intermediate calculations:
  // Q1 = 50 * (1200 / 1000)^(-1.2) = 40.17468766677614 (rounds to 40.2 units for display)
  const expectedQ1 = 50 * (1200 / 1000) ** -1.2
  assert.ok(Math.abs(result.proposed.quantity - expectedQ1) < 1e-12)
  assert.equal(formatQuantity(result.proposed.quantity), '40.2')

  assert.ok(Math.abs(result.proposed.revenue - 1200 * expectedQ1) < 1e-9)
  assert.ok(Math.abs(result.proposed.totalCost - 600 * expectedQ1) < 1e-9)
  assert.ok(Math.abs(result.proposed.grossProfit - 600 * expectedQ1) < 1e-9)
  assert.ok(Math.abs(result.proposed.profitMargin - 50) < 1e-9)

  // Verify directional indicators for the price increase
  assert.equal(result.changes.price.direction, 'increase')
  assert.equal(result.changes.quantity.direction, 'decrease')
  assert.equal(result.changes.revenue.direction, 'decrease')
  assert.equal(result.changes.totalCost.direction, 'decrease')
  assert.equal(result.changes.grossProfit.direction, 'increase')
  assert.equal(result.changes.profitMargin.direction, 'increase')
})

test('simulates a price decrease and reflects higher demand with lower unit margin', () => {
  const result = simulatePriceChange({
    currentPrice: 100,
    unitCost: 60,
    currentQuantity: 100,
    proposedPrice: 80,
    priceElasticity: -1.2,
  })

  const expectedQ1 = 100 * 0.8 ** -1.2
  assert.ok(result.proposed.quantity > result.current.quantity)
  assert.ok(Math.abs(result.proposed.quantity - expectedQ1) < 1e-12)
  assert.equal(result.changes.price.direction, 'decrease')
  assert.equal(result.changes.quantity.direction, 'increase')
  assert.equal(result.changes.revenue.direction, 'increase')
  assert.equal(result.changes.totalCost.direction, 'increase')
  assert.equal(result.changes.grossProfit.direction, 'decrease')
  assert.equal(result.changes.profitMargin.direction, 'decrease')
})

test('returns identical metrics and unchanged directions when proposed price equals current price', () => {
  const product = products[0]
  const result = simulatePriceChange({
    currentPrice: product.price,
    unitCost: product.unitCost,
    currentQuantity: product.monthlySales,
    proposedPrice: product.price,
    priceElasticity: product.priceElasticity,
  })

  assert.deepEqual(result.proposed, result.current)

  for (const metricKey of [
    'price',
    'quantity',
    'revenue',
    'totalCost',
    'grossProfit',
    'profitMargin',
  ]) {
    assert.equal(result.changes[metricKey].difference, 0)
    assert.equal(result.changes[metricKey].percentChange, 0)
    assert.equal(result.changes[metricKey].direction, 'unchanged')
  }
})

test('prevents division-by-zero when baseline quantity is zero', () => {
  const result = simulatePriceChange({
    currentPrice: 25,
    unitCost: 10,
    currentQuantity: 0,
    proposedPrice: 30,
    priceElasticity: -1.2,
  })

  assert.equal(result.current.revenue, 0)
  assert.equal(result.current.profitMargin, 0)
  assert.equal(result.proposed.quantity, 0)
  assert.equal(result.proposed.profitMargin, 0)
  assert.equal(result.changes.revenue.percentChange, 0)
})

test('rejects invalid, zero, or negative prices and invalid parameters', () => {
  assert.throws(() => simulatePriceChange(null), TypeError)

  for (const invalidPrice of [0, -10]) {
    assert.throws(
      () =>
        simulatePriceChange({
          currentPrice: invalidPrice,
          unitCost: 5,
          currentQuantity: 20,
          proposedPrice: 15,
        }),
      RangeError,
    )

    assert.throws(
      () =>
        simulatePriceChange({
          currentPrice: 15,
          unitCost: 5,
          currentQuantity: 20,
          proposedPrice: invalidPrice,
        }),
      RangeError,
    )
  }

  for (const nonFinite of [undefined, '25', Number.NaN, Infinity]) {
    assert.throws(
      () =>
        simulatePriceChange({
          currentPrice: 25,
          unitCost: 10,
          currentQuantity: 50,
          proposedPrice: nonFinite,
        }),
      TypeError,
    )
  }

  assert.throws(
    () =>
      calculateScenarioMetrics({
        price: 20,
        unitCost: -1,
        quantity: 10,
      }),
    RangeError,
  )
})

test('evaluatePriceSimulation safely handles user input strings for the UI', () => {
  const product = products[0]

  const valid = evaluatePriceSimulation({
    product,
    proposedPriceInput: '32',
  })
  assert.equal(valid.isValid, true)
  assert.equal(valid.error, null)
  assert.ok(valid.simulation.proposed.quantity < product.monthlySales)

  for (const invalidInput of ['', '   ', '0', '-5', 'abc']) {
    const outcome = evaluatePriceSimulation({
      product,
      proposedPriceInput: invalidInput,
    })
    assert.equal(outcome.isValid, false)
    assert.equal(typeof outcome.error, 'string')
    assert.equal(outcome.simulation, null)
  }
})

test('formats display quantities and percentages only at presentation time', () => {
  assert.equal(formatQuantity(40.17002886), '40.2')
  assert.equal(formatSignedQuantity(-9.8299711), '−9.8')
  assert.equal(formatPercentage(-19.659942, { showSign: true }), '−19.7%')
  assert.equal(formatPercentage(20.510086, { showSign: true }), '+20.5%')
})
