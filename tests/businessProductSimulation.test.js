import assert from 'node:assert/strict'
import test from 'node:test'
import { DEFAULT_PRICE_ELASTICITY } from '../src/data/reference/coffeeBenchmark.js'
import {
  evaluatePriceSimulation,
  simulatePriceChange,
} from '../src/features/simulation/domain/simulatePriceChange.js'
import {
  buildSimulationWorkbench,
  resolveSimulationProduct,
} from '../src/features/simulation/domain/simulationSelection.js'
import {
  INITIAL_SIMULATION_RUN_STATE,
  getVisibleSimulationResult,
  isSimulationResultStale,
  runSimulation,
} from '../src/features/simulation/domain/simulationRun.js'

const BUSINESS_ID = 'business-1'

function domainProduct(overrides = {}) {
  return {
    id: 'product-1',
    businessId: BUSINESS_ID,
    scope: 'business',
    sku: 'CUP-101',
    name: { en: 'Speckled Mug', ar: 'كوب منقّط' },
    category: { en: 'Cups & mugs', ar: 'أكواب وأقداح' },
    status: 'active',
    price: { amount: 25, currency: 'EUR' },
    unitCost: { amount: 10, currency: 'EUR' },
    suggestedPrice: { amount: 29, currency: 'EUR' },
    priceElasticity: -1.3,
    ...overrides,
  }
}

function salesRecord({
  id,
  productId = 'product-1',
  start,
  end,
  granularity = 'month',
  unitsSold,
  returnsUnits,
  businessId = BUSINESS_ID,
}) {
  const record = {
    id,
    businessId,
    productId,
    period: { start, end, granularity },
    unitsSold,
    currency: 'EUR',
    source: { kind: 'manual' },
  }

  if (returnsUnits !== undefined) {
    record.returnsUnits = returnsUnits
  }

  return record
}

function monthlySales(productId, januaryUnits, februaryUnits, marchUnits = 0) {
  return [
    salesRecord({
      id: `sale-${productId}-jan`,
      productId,
      start: '2024-01-01',
      end: '2024-01-31',
      unitsSold: januaryUnits,
    }),
    salesRecord({
      id: `sale-${productId}-feb`,
      productId,
      start: '2024-02-01',
      end: '2024-02-29',
      unitsSold: februaryUnits,
    }),
    ...(marchUnits > 0
      ? [
          salesRecord({
            id: `sale-${productId}-mar`,
            productId,
            start: '2024-03-01',
            end: '2024-03-31',
            unitsSold: marchUnits,
          }),
        ]
      : []),
  ]
}

function quarterlySales(productId, januaryUnits, februaryUnits, marchUnits) {
  return monthlySales(productId, januaryUnits, februaryUnits, marchUnits)
}

function dailySales(productId, count, unitsSold) {
  const start = Date.parse('2024-02-01T00:00:00Z')

  return Array.from({ length: count }, (_, index) => {
    const day = new Date(start + index * 86400000).toISOString().slice(0, 10)
    return salesRecord({
      id: `sale-${productId}-${index}`,
      productId,
      start: day,
      end: day,
      granularity: 'day',
      unitsSold,
    })
  })
}

function workbenchFor(product, salesRecords) {
  return buildSimulationWorkbench([product], salesRecords, {
    businessId: BUSINESS_ID,
  }).products[0]
}

test('maps a business product to the simulator view model', () => {
  const view = workbenchFor(
    domainProduct(),
    monthlySales('product-1', 100, 80),
  )

  assert.equal(view.id, 'product-1')
  assert.equal(view.name, 'Speckled Mug')
  assert.equal(view.nameAr, 'كوب منقّط')
  assert.equal(view.category, 'Cups & mugs')
  assert.equal(view.currency, 'EUR')
  assert.equal(view.price, 25)
  assert.equal(view.unitCost, 10)
  assert.equal(view.monthlySales, 90)
  assert.equal(view.requiresManualBaseline, false)
  assert.equal(view.elasticitySource, 'supplied')
})

test('normalizes demand by observed months, not by raw record totals', () => {
  const view = workbenchFor(
    domainProduct(),
    quarterlySales('product-1', 90, 120, 150),
  )

  assert.equal(view.baseline.totals.unitsSold, 360)
  assert.equal(view.baseline.totals.observedMonths, 3)
  assert.equal(view.baseline.monthlyUnits, 120)
  assert.equal(view.monthlySales, 120)
  assert.equal(view.baseline.confidence, 'adequate')
})

test('weights daily records by observed duration', () => {
  const view = workbenchFor(domainProduct(), dailySales('product-1', 30, 2))

  assert.equal(view.baseline.totals.unitsSold, 60)
  assert.equal(view.baseline.confidence, 'low')
  assert.ok(view.baseline.totals.observedMonths < 1)
  assert.ok(view.monthlySales > 60)
})

test('rejects a product from another business', () => {
  assert.throws(
    () =>
      buildSimulationWorkbench(
        [domainProduct({ businessId: 'business-2' })],
        [],
        { businessId: BUSINESS_ID },
      ),
    RangeError,
  )
})

test('rejects a sales record from another business', () => {
  const record = salesRecord({
    id: 'sale-foreign',
    start: '2024-01-01',
    end: '2024-01-31',
    unitsSold: 20,
    businessId: 'business-2',
  })

  assert.throws(
    () =>
      buildSimulationWorkbench([domainProduct()], [record], {
        businessId: BUSINESS_ID,
      }),
    RangeError,
  )
})

test("keeps each product's baseline isolated from other products' records", () => {
  const mug = domainProduct()
  const bowl = domainProduct({
    id: 'product-2',
    sku: 'BWL-102',
    name: { en: 'Serving Bowl' },
    price: { amount: 40, currency: 'EUR' },
    unitCost: { amount: 18, currency: 'EUR' },
  })

  const workbench = buildSimulationWorkbench(
    [mug, bowl],
    quarterlySales('product-1', 90, 120, 150),
    { businessId: BUSINESS_ID },
  )

  assert.equal(workbench.products[0].monthlySales, 120)
  assert.equal(workbench.products[1].baseline.monthlyUnits, null)
  assert.equal(workbench.products[1].requiresManualBaseline, true)
})

test('requires a manual baseline when no sales history exists', () => {
  const view = workbenchFor(domainProduct(), [])

  assert.equal(view.baseline.monthlyUnits, null)
  assert.equal(view.requiresManualBaseline, true)
  assert.deepEqual(
    view.baseline.warnings.map((warning) => warning.code),
    ['no_sales_history'],
  )
  assert.deepEqual(resolveSimulationProduct(view), {
    ok: false,
    reason: 'manual_baseline_required',
    product: null,
  })
})

test('requires a manual baseline when observed demand is zero', () => {
  const view = workbenchFor(
    domainProduct(),
    monthlySales('product-1', 0, 0),
  )

  assert.equal(view.baseline.monthlyUnits, 0)
  assert.equal(view.requiresManualBaseline, true)
  assert.ok(
    view.baseline.warnings.some(
      (warning) => warning.code === 'zero_observed_demand',
    ),
  )
  assert.equal(
    resolveSimulationProduct(view).reason,
    'manual_baseline_required',
  )
})

test('invalidates the automatic baseline for duplicate periods', () => {
  const view = workbenchFor(domainProduct(), [
    salesRecord({
      id: 'sale-1',
      start: '2024-01-01',
      end: '2024-01-31',
      unitsSold: 50,
    }),
    salesRecord({
      id: 'sale-2',
      start: '2024-01-01',
      end: '2024-01-31',
      unitsSold: 55,
    }),
  ])

  assert.equal(view.baseline.monthlyUnits, null)
  assert.ok(
    view.baseline.warnings.some(
      (warning) => warning.code === 'duplicate_period',
    ),
  )
})

test('invalidates the automatic baseline for overlapping periods', () => {
  const view = workbenchFor(domainProduct(), [
    salesRecord({
      id: 'sale-1',
      start: '2024-01-01',
      end: '2024-01-20',
      unitsSold: 50,
    }),
    salesRecord({
      id: 'sale-2',
      start: '2024-01-15',
      end: '2024-02-15',
      unitsSold: 55,
    }),
  ])

  assert.equal(view.baseline.monthlyUnits, null)
  assert.ok(
    view.baseline.warnings.some(
      (warning) => warning.code === 'overlapping_periods',
    ),
  )
})

test('accepts a valid user-provided baseline', () => {
  const view = workbenchFor(domainProduct(), [])

  const resolved = resolveSimulationProduct(view, { manualMonthlyUnits: '150' })

  assert.equal(resolved.ok, true)
  assert.equal(resolved.product.monthlySales, 150)
  assert.deepEqual(resolved.product.baselineInput, {
    quantity: 150,
    source: 'user',
  })
  assert.equal(resolved.product.baseline.confidence, 'none')
})

test('rejects invalid user-provided baselines', () => {
  const view = workbenchFor(domainProduct(), [])

  for (const manualMonthlyUnits of [0, -5, 'abc', Number.NaN, Infinity, true, []]) {
    assert.deepEqual(
      resolveSimulationProduct(view, { manualMonthlyUnits }),
      { ok: false, reason: 'manual_baseline_invalid', product: null },
      `${String(manualMonthlyUnits)} must be invalid`,
    )
  }

  assert.equal(
    resolveSimulationProduct(view, { manualMonthlyUnits: '   ' }).reason,
    'manual_baseline_required',
  )
})

test('uses supplied elasticity when the product has one', () => {
  const view = workbenchFor(
    domainProduct({ priceElasticity: -1.3 }),
    monthlySales('product-1', 100, 100, 100),
  )
  const resolved = resolveSimulationProduct(view)

  assert.equal(view.elasticitySource, 'supplied')
  assert.equal(resolved.product.priceElasticity, -1.3)

  const evaluation = evaluatePriceSimulation({
    product: resolved.product,
    proposedPriceInput: '30',
  })

  assert.equal(evaluation.isValid, true)
  assert.equal(evaluation.simulation.assumptions.priceElasticity, -1.3)
})

test('falls back to the documented default elasticity when none is supplied', () => {
  const view = workbenchFor(
    domainProduct({ priceElasticity: undefined }),
    monthlySales('product-1', 100, 100, 100),
  )
  const resolved = resolveSimulationProduct(view)

  assert.equal(view.elasticitySource, 'assumed')

  const evaluation = evaluatePriceSimulation({
    product: resolved.product,
    proposedPriceInput: '30',
  })

  assert.equal(
    evaluation.simulation.assumptions.priceElasticity,
    DEFAULT_PRICE_ELASTICITY,
  )
})

test('blocks a stored product with non-negative supplied elasticity from producing results', () => {
  const view = workbenchFor(
    domainProduct({ priceElasticity: 23 }),
    monthlySales('product-1', 100, 100, 100),
  )
  const resolved = resolveSimulationProduct(view)

  assert.equal(view.elasticitySource, 'supplied')
  assert.equal(resolved.ok, true)

  const evaluation = evaluatePriceSimulation({
    product: resolved.product,
    proposedPriceInput: '30',
  })

  assert.equal(evaluation.isValid, false)
  assert.equal(evaluation.errorCode, 'invalid_elasticity')
  assert.equal(evaluation.simulation, null)
})

test('matches the existing engine calculation exactly', () => {
  const resolved = resolveSimulationProduct(
    workbenchFor(domainProduct(), monthlySales('product-1', 100, 100, 100)),
  )

  const evaluation = evaluatePriceSimulation({
    product: resolved.product,
    proposedPriceInput: '31',
  })

  assert.equal(evaluation.isValid, true)
  assert.deepEqual(
    evaluation.simulation,
    simulatePriceChange({
      currentPrice: 25,
      unitCost: 10,
      currentQuantity: 100,
      proposedPrice: 31,
      priceElasticity: -1.3,
    }),
  )
})

test('does not expose a result before an explicit run', () => {
  const resolved = resolveSimulationProduct(
    workbenchFor(domainProduct(), monthlySales('product-1', 100, 100, 100)),
  )

  assert.equal(
    getVisibleSimulationResult(INITIAL_SIMULATION_RUN_STATE, resolved.product.id),
    null,
  )
})

test('stores a result only after an explicit run', () => {
  const resolved = resolveSimulationProduct(
    workbenchFor(domainProduct(), monthlySales('product-1', 100, 100, 100)),
  )

  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: resolved.product,
    proposedPriceInput: '29',
  })
  const simulation = getVisibleSimulationResult(state, resolved.product.id)

  assert.ok(simulation)
  assert.equal(simulation.current.quantity, 100)
  assert.equal(simulation.proposed.price, 29)
  assert.equal(
    isSimulationResultStale(state, resolved.product, '29'),
    false,
  )
})

test('marks a result stale when the proposed price changes', () => {
  const resolved = resolveSimulationProduct(
    workbenchFor(domainProduct(), monthlySales('product-1', 100, 100, 100)),
  )

  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: resolved.product,
    proposedPriceInput: '29',
  })

  assert.equal(isSimulationResultStale(state, resolved.product, '31'), true)
  assert.equal(isSimulationResultStale(state, resolved.product, '29'), false)
})

test('marks a result stale when the product baseline changes', () => {
  const resolved = resolveSimulationProduct(
    workbenchFor(domainProduct(), monthlySales('product-1', 100, 100, 100)),
  )

  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: resolved.product,
    proposedPriceInput: '29',
  })

  const editedProduct = { ...resolved.product, monthlySales: 140 }

  assert.equal(isSimulationResultStale(state, editedProduct, '29'), true)
  assert.equal(
    getVisibleSimulationResult(state, resolved.product.id).current.quantity,
    100,
  )
})

test('keeps results hidden for a different product', () => {
  const resolved = resolveSimulationProduct(
    workbenchFor(domainProduct(), monthlySales('product-1', 100, 100, 100)),
  )

  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: resolved.product,
    proposedPriceInput: '29',
  })

  assert.equal(getVisibleSimulationResult(state, 'product-2'), null)
  assert.equal(isSimulationResultStale(state, { ...resolved.product, id: 'product-2' }, '29'), false)
})

test('replaces the stored result on repeated runs', () => {
  const resolved = resolveSimulationProduct(
    workbenchFor(domainProduct(), monthlySales('product-1', 100, 100, 100)),
  )

  const firstRun = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: resolved.product,
    proposedPriceInput: '29',
  })
  const secondRun = runSimulation(firstRun, {
    product: resolved.product,
    proposedPriceInput: '35',
  })

  const simulation = getVisibleSimulationResult(secondRun, resolved.product.id)

  assert.equal(simulation.proposed.price, 35)
  assert.equal(isSimulationResultStale(secondRun, resolved.product, '35'), false)
  assert.equal(isSimulationResultStale(secondRun, resolved.product, '29'), true)
})

test('keeps the last successful result after an invalid run attempt', () => {
  const resolved = resolveSimulationProduct(
    workbenchFor(domainProduct(), monthlySales('product-1', 100, 100, 100)),
  )

  const firstRun = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: resolved.product,
    proposedPriceInput: '29',
  })
  const failedRun = runSimulation(firstRun, {
    product: resolved.product,
    proposedPriceInput: '0',
  })

  assert.equal(failedRun.errorCode, 'non_positive')
  assert.equal(
    getVisibleSimulationResult(failedRun, resolved.product.id).proposed.price,
    29,
  )
  assert.equal(isSimulationResultStale(failedRun, resolved.product, '0'), true)
})
