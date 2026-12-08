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
  formatSignedCurrency,
  formatSignedQuantity,
} from '../src/utils/formatSimulationMetrics.js'
import { formatCurrency } from '../src/utils/formatCurrency.js'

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

test('keeps sub-unit demand visible instead of rounding it to zero', () => {
  assert.equal(formatQuantity(0), '0')
  assert.equal(formatQuantity(0.5), '0.5')
  assert.equal(formatQuantity(0.123456), '0.1235')
  assert.equal(formatQuantity(0.00001144), '0.00001144')
  assert.equal(formatQuantity(1e-7), '1E-7')
  assert.equal(formatQuantity(120), '120')
  assert.equal(formatQuantity(40.17002886), '40.2')
  assert.equal(formatSignedQuantity(-0.00001144), '−0.00001144')
})

test('shows the tiny positive demand from an extreme elasticity scenario', () => {
  const result = simulatePriceChange({
    currentPrice: 5,
    unitCost: 100,
    currentQuantity: 12,
    proposedPrice: 10,
    priceElasticity: -20,
  })

  assert.ok(result.proposed.quantity > 0)
  assert.ok(result.proposed.quantity < 1)
  assert.equal(formatQuantity(result.proposed.quantity), '0.00001144')
  assert.notEqual(formatQuantity(result.proposed.quantity), '0')
})

test('formats tiny signed currency honestly', () => {
  assert.equal(
    formatSignedCurrency(-0.001, { currency: 'USD' }),
    '−<$0.01',
  )
  assert.equal(
    formatSignedCurrency(0.001, { currency: 'USD' }),
    '+<$0.01',
  )
  assert.equal(formatSignedCurrency(0, { currency: 'USD' }), '$0.00')
  assert.equal(
    formatSignedCurrency(-1234.56, { currency: 'USD' }),
    '−$1,234.56',
  )
})

test('rejects non-negative or non-finite supplied elasticity', () => {
  const baseInput = {
    currentPrice: 25,
    unitCost: 10,
    currentQuantity: 120,
    proposedPrice: 30,
  }

  for (const priceElasticity of [23, 1, 0, -0]) {
    assert.throws(
      () => simulatePriceChange({ ...baseInput, priceElasticity }),
      RangeError,
      `${priceElasticity} must be rejected`,
    )
  }

  for (const priceElasticity of [Number.NaN, Infinity, -Infinity, 'elastic']) {
    assert.throws(
      () => simulatePriceChange({ ...baseInput, priceElasticity }),
      TypeError,
    )
  }
})

test('evaluatePriceSimulation returns a structured elasticity error for stored products', () => {
  for (const priceElasticity of [23, 0]) {
    const outcome = evaluatePriceSimulation({
      product: { ...products[0], priceElasticity },
      proposedPriceInput: '32',
    })

    assert.equal(outcome.isValid, false)
    assert.equal(outcome.errorCode, 'invalid_elasticity')
    assert.equal(outcome.simulation, null)
    assert.equal(typeof outcome.error, 'string')
  }
})

test('uses the documented default when elasticity is omitted', () => {
  const outcome = evaluatePriceSimulation({
    product: { ...products[0], priceElasticity: undefined },
    proposedPriceInput: '32',
  })

  assert.equal(outcome.isValid, true)
  assert.equal(outcome.simulation.assumptions.priceElasticity, -1.2)
})

test('rejects overflow from extreme elasticity as a structured calculation error', () => {
  const outcome = evaluatePriceSimulation({
    product: {
      id: 'extreme-elasticity',
      price: 100,
      unitCost: 40,
      monthlySales: 100,
      priceElasticity: -10000,
    },
    proposedPriceInput: '50',
  })

  assert.equal(outcome.isValid, false)
  assert.equal(outcome.errorCode, 'calculation')
  assert.equal(outcome.simulation, null)
})

test('rejects invalid baseline demand and unit cost', () => {
  assert.throws(
    () =>
      simulatePriceChange({
        currentPrice: 10,
        unitCost: -1,
        currentQuantity: 10,
        proposedPrice: 12,
        priceElasticity: -1.2,
      }),
    RangeError,
  )

  assert.throws(
    () =>
      simulatePriceChange({
        currentPrice: 10,
        unitCost: 5,
        currentQuantity: -1,
        proposedPrice: 12,
        priceElasticity: -1.2,
      }),
    RangeError,
  )

  for (const invalidQuantity of [Number.NaN, Infinity, '10']) {
    assert.throws(
      () =>
        simulatePriceChange({
          currentPrice: 10,
          unitCost: 5,
          currentQuantity: invalidQuantity,
          proposedPrice: 12,
          priceElasticity: -1.2,
        }),
      TypeError,
    )
  }
})

test('keeps unit cost above selling price mathematically valid and reports a loss', () => {
  const result = simulatePriceChange({
    currentPrice: 3,
    unitCost: 24,
    currentQuantity: 120,
    proposedPrice: 17.01,
    priceElasticity: -1.2,
  })

  assert.ok(result.proposed.quantity > 0)
  assert.ok(result.proposed.grossProfit < 0)
  assert.ok(result.proposed.profitMargin < 0)
})

test('formats very large valid results compactly while preserving exact values', () => {
  const result = simulatePriceChange({
    currentPrice: 100,
    unitCost: 40,
    currentQuantity: 1e9,
    proposedPrice: 90,
    priceElasticity: -1.2,
  })

  assert.ok(Number.isFinite(result.proposed.revenue))
  assert.ok(result.proposed.revenue > 1e11)
  assert.equal(
    formatCurrency(result.proposed.revenue, { currency: 'USD' }),
    '$102.1B',
  )
  assert.equal(
    formatCurrency(result.proposed.revenue, {
      currency: 'USD',
      notation: 'standard',
    }),
    '$102,129,568,760.01',
  )
  assert.equal(
    formatQuantity(result.proposed.quantity, { notation: 'standard' }),
    '1,134,772,986.2',
  )
})
