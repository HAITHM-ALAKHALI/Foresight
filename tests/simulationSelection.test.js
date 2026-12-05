import assert from 'node:assert/strict'
import test from 'node:test'
import { DEFAULT_PRICE_ELASTICITY } from '../src/data/reference/coffeeBenchmark.js'
import { evaluatePriceSimulation } from '../src/features/simulation/domain/simulatePriceChange.js'
import {
  BASELINE_INPUT_SOURCES,
  ELASTICITY_SOURCES,
  buildSimulationWorkbench,
  getDefaultSimulationProposedPrice,
  localizeWorkbenchProducts,
  resolveSimulationProduct,
  selectDefaultSimulationProduct,
} from '../src/features/simulation/domain/simulationSelection.js'

const BUSINESS_ID = 'business-1'

function domainProduct(overrides = {}) {
  return {
    id: 'product-1',
    businessId: BUSINESS_ID,
    scope: 'business',
    sku: 'CED-101',
    name: { en: 'Speckled Stoneware Mug', ar: 'كوب حجري منقّط' },
    category: { en: 'Cups & mugs', ar: 'أكواب وأقداح' },
    status: 'active',
    price: { amount: 24, currency: 'EUR' },
    unitCost: { amount: 9.5, currency: 'EUR' },
    suggestedPrice: { amount: 27, currency: 'EUR' },
    priceElasticity: -1.3,
    visual: { tone: 'clay', monogram: 'SM' },
    ...overrides,
  }
}

function salesRecord({ id, productId, start, end, granularity = 'month', unitsSold, businessId = BUSINESS_ID }) {
  return {
    id,
    businessId,
    productId,
    period: { start, end, granularity },
    unitsSold,
    currency: 'EUR',
    source: { kind: 'manual' },
  }
}

function quarterlySales(productId, januaryUnits, februaryUnits, marchUnits) {
  return [
    salesRecord({ id: `sale-${productId}-jan`, productId, start: '2024-01-01', end: '2024-01-31', unitsSold: januaryUnits }),
    salesRecord({ id: `sale-${productId}-feb`, productId, start: '2024-02-01', end: '2024-02-29', unitsSold: februaryUnits }),
    salesRecord({ id: `sale-${productId}-mar`, productId, start: '2024-03-01', end: '2024-03-31', unitsSold: marchUnits }),
  ]
}

function dailySales(productId, count, unitsSold) {
  const start = Date.parse('2024-02-01T00:00:00Z')

  return Array.from({ length: count }, (_, index) => {
    const day = new Date(start + index * 86400000).toISOString().slice(0, 10)
    return salesRecord({ id: `sale-${productId}-${index}`, productId, start: day, end: day, granularity: 'day', unitsSold })
  })
}

test('publishes the provenance vocabularies', () => {
  assert.deepEqual(ELASTICITY_SOURCES, ['supplied', 'assumed'])
  assert.deepEqual(BASELINE_INPUT_SOURCES, ['computed', 'user'])
})

test('builds simulator-shaped products with a duration-weighted baseline for each', () => {
  const mug = domainProduct()
  const bowl = domainProduct({
    id: 'product-2',
    sku: 'CED-102',
    name: { en: 'Ash Glaze Serving Bowl', ar: 'وعاء تقديم' },
    category: { en: 'Serving ware' },
    price: { amount: 42, currency: 'EUR' },
    unitCost: { amount: 16, currency: 'EUR' },
    priceElasticity: -1.25,
  })

  const workbench = buildSimulationWorkbench(
    [mug, bowl],
    [...quarterlySales(mug.id, 90, 120, 150), ...quarterlySales(bowl.id, 60, 60, 60)],
    { businessId: BUSINESS_ID },
  )

  assert.equal(workbench.businessId, BUSINESS_ID)
  assert.equal(workbench.products.length, 2)

  const [mugView, bowlView] = workbench.products

  assert.deepEqual(mugView, {
    id: 'product-1',
    sku: 'CED-101',
    name: 'Speckled Stoneware Mug',
    nameAr: 'كوب حجري منقّط',
    category: 'Cups & mugs',
    categoryAr: 'أكواب وأقداح',
    status: 'active',
    price: 24,
    unitCost: 9.5,
    suggestedPrice: 27,
    priceElasticity: -1.3,
    currency: 'EUR',
    tone: 'clay',
    monogram: 'SM',
    elasticitySource: 'supplied',
    baseline: {
      productId: 'product-1',
      monthlyUnits: 120,
      confidence: 'adequate',
      unitsBasis: 'gross',
      warnings: [],
      totals: {
        recordCount: 3,
        unitsSold: 360,
        returnsUnits: 0,
        observedDays: 91,
        observedMonths: 3,
      },
      coverage: {
        earliest: '2024-01-01',
        latest: '2024-03-31',
        spanDays: 91,
        spanMonths: 91 / (365.2425 / 12),
        coverageRatio: 1,
        granularities: ['month'],
      },
    },
    monthlySales: 120,
    requiresManualBaseline: false,
  })

  assert.equal(bowlView.monthlySales, 60)
  assert.equal(bowlView.baseline.confidence, 'adequate')
  assert.equal(bowlView.price, 42)
  assert.equal(bowlView.categoryAr, null)
})

test("keeps a product's baseline isolated from other products' sales", () => {
  const mug = domainProduct()
  const bowl = domainProduct({ id: 'product-2' })

  const workbench = buildSimulationWorkbench([mug, bowl], quarterlySales(bowl.id, 60, 60, 60), {
    businessId: BUSINESS_ID,
  })

  const [mugView, bowlView] = workbench.products

  // The mug sold nothing that we know of; the bowl's 180 units are not its data.
  assert.equal(mugView.monthlySales, null)
  assert.equal(mugView.requiresManualBaseline, true)
  assert.deepEqual(mugView.baseline.warnings, [{ code: 'no_sales_history', recordIds: [] }])
  assert.equal(bowlView.monthlySales, 60)
})

test('marks elasticity as assumed when the product does not supply one', () => {
  const [view] = buildSimulationWorkbench(
    [domainProduct({ priceElasticity: undefined, suggestedPrice: undefined, category: undefined, visual: undefined })],
    [],
    { businessId: BUSINESS_ID },
  ).products

  assert.equal(view.priceElasticity, undefined)
  assert.equal(view.elasticitySource, 'assumed')
  assert.equal(view.suggestedPrice, undefined)
  assert.equal(view.category, '')
  assert.equal(view.categoryAr, null)
  assert.equal(view.tone, undefined)
  assert.equal(view.monogram, undefined)
})

test('rejects data from another business instead of merging it', () => {
  const mug = domainProduct()
  const foreignProduct = domainProduct({ id: 'product-9', businessId: 'business-2' })
  const foreignRecord = salesRecord({
    id: 'sale-foreign',
    productId: mug.id,
    start: '2024-01-01',
    end: '2024-01-31',
    unitsSold: 10,
    businessId: 'business-2',
  })

  assert.throws(
    () => buildSimulationWorkbench([mug, foreignProduct], [], { businessId: BUSINESS_ID }),
    RangeError,
  )
  assert.throws(
    () => buildSimulationWorkbench([mug], [foreignRecord], { businessId: BUSINESS_ID }),
    RangeError,
  )
})

test('rejects benchmark products, which are not business data', () => {
  const benchmark = domainProduct({ id: 'coffee-demo', scope: 'benchmark', businessId: null })

  assert.throws(
    () => buildSimulationWorkbench([benchmark], [], { businessId: BUSINESS_ID }),
    RangeError,
  )
})

test('requires the active business id', () => {
  assert.throws(() => buildSimulationWorkbench([], []), TypeError)
  assert.throws(() => buildSimulationWorkbench([], [], { businessId: '' }), TypeError)
  assert.throws(() => buildSimulationWorkbench([], [], { businessId: '  ' }), TypeError)
  assert.throws(() => buildSimulationWorkbench([], [], { businessId: 7 }), TypeError)
})

test('returns an empty workbench for a business without products', () => {
  assert.deepEqual(buildSimulationWorkbench([], [], { businessId: BUSINESS_ID }), {
    businessId: BUSINESS_ID,
    products: [],
  })
})

test('rejects structurally invalid input', () => {
  assert.throws(() => buildSimulationWorkbench(null, [], { businessId: BUSINESS_ID }), TypeError)
  assert.throws(() => buildSimulationWorkbench([], null, { businessId: BUSINESS_ID }), TypeError)
  assert.throws(() => buildSimulationWorkbench([null], [], { businessId: BUSINESS_ID }), TypeError)
  assert.throws(() => buildSimulationWorkbench([{}], [], { businessId: BUSINESS_ID }), RangeError)
  assert.throws(
    () =>
      buildSimulationWorkbench(
        [domainProduct({ price: 24 })],
        [],
        { businessId: BUSINESS_ID },
      ),
    TypeError,
  )
  assert.throws(
    () =>
      buildSimulationWorkbench(
        [domainProduct()],
        [null],
        { businessId: BUSINESS_ID },
      ),
    TypeError,
  )
})

test('selects the first product by default and nothing for an empty catalog', () => {
  const first = { id: 'a' }
  const second = { id: 'b' }

  assert.equal(selectDefaultSimulationProduct([first, second]), first)
  assert.equal(selectDefaultSimulationProduct([]), null)
  assert.equal(selectDefaultSimulationProduct(null), null)
})

test('proposes the suggested price and falls back to the current price', () => {
  assert.equal(getDefaultSimulationProposedPrice({ price: 24, suggestedPrice: 27 }), '27')
  assert.equal(getDefaultSimulationProposedPrice({ price: 24.5 }), '24.5')
})

function workbenchFor(product, salesRecords) {
  return buildSimulationWorkbench([product], salesRecords, { businessId: BUSINESS_ID })
    .products[0]
}

test('resolves a simulator-ready product from a computed baseline', () => {
  const view = workbenchFor(domainProduct(), quarterlySales('product-1', 90, 120, 150))

  const result = resolveSimulationProduct(view)

  assert.deepEqual(result, {
    ok: true,
    reason: null,
    product: { ...view, monthlySales: 120, baselineInput: { quantity: 120, source: 'computed' } },
  })
  // The workbench product itself is not mutated.
  assert.equal(view.baselineInput, undefined)
})

test('requires a manual baseline when the records cannot support an estimate', () => {
  const view = workbenchFor(domainProduct(), dailySales('product-1', 3, 10))

  assert.equal(view.requiresManualBaseline, true)
  assert.deepEqual(resolveSimulationProduct(view), {
    ok: false,
    reason: 'manual_baseline_required',
    product: null,
  })

  const resolved = resolveSimulationProduct(view, { manualMonthlyUnits: '130' })

  assert.equal(resolved.ok, true)
  assert.equal(resolved.product.monthlySales, 130)
  assert.deepEqual(resolved.product.baselineInput, { quantity: 130, source: 'user' })
  // The observed data stays visible for disclosure next to the manual value.
  assert.equal(resolved.product.baseline.confidence, 'none')
})

test('rejects an invalid manual baseline', () => {
  const view = workbenchFor(domainProduct(), [])

  for (const manualMonthlyUnits of [0, -5, 'abc', Number.NaN, Infinity, true, []]) {
    assert.deepEqual(
      resolveSimulationProduct(view, { manualMonthlyUnits }),
      { ok: false, reason: 'manual_baseline_invalid', product: null },
      `${String(manualMonthlyUnits)} must be invalid`,
    )
  }

  // Blank input means the user has not answered yet.
  assert.equal(
    resolveSimulationProduct(view, { manualMonthlyUnits: '   ' }).reason,
    'manual_baseline_required',
  )
})

test('lets a manual baseline override a computed one and records it as user-provided', () => {
  const view = workbenchFor(domainProduct(), quarterlySales('product-1', 90, 120, 150))

  const resolved = resolveSimulationProduct(view, { manualMonthlyUnits: 100 })

  assert.equal(resolved.ok, true)
  assert.equal(resolved.product.monthlySales, 100)
  assert.deepEqual(resolved.product.baselineInput, { quantity: 100, source: 'user' })
})

test('requires a manual baseline when observed demand is zero', () => {
  const view = workbenchFor(domainProduct(), quarterlySales('product-1', 0, 0, 0))

  assert.equal(view.monthlySales, 0)
  assert.equal(view.requiresManualBaseline, true)
  assert.equal(resolveSimulationProduct(view).reason, 'manual_baseline_required')

  const resolved = resolveSimulationProduct(view, { manualMonthlyUnits: 50 })

  assert.deepEqual(resolved.product.baselineInput, { quantity: 50, source: 'user' })
})

test('rejects a product without a sales baseline', () => {
  assert.throws(() => resolveSimulationProduct({ id: 'product-1' }), TypeError)
  assert.throws(() => resolveSimulationProduct(null), TypeError)
})

test('feeds the untouched pricing simulation with the resolved baseline', () => {
  const view = workbenchFor(domainProduct(), quarterlySales('product-1', 90, 120, 150))

  const evaluation = evaluatePriceSimulation({
    product: resolveSimulationProduct(view).product,
    proposedPriceInput: '30',
  })

  assert.equal(evaluation.isValid, true)
  assert.equal(evaluation.simulation.current.quantity, 120)
  assert.equal(evaluation.simulation.assumptions.priceElasticity, -1.3)
})

test('hands an assumed product elasticity to the simulation as the documented default', () => {
  const view = workbenchFor(
    domainProduct({ priceElasticity: undefined }),
    quarterlySales('product-1', 90, 120, 150),
  )

  const evaluation = evaluatePriceSimulation({
    product: resolveSimulationProduct(view).product,
    proposedPriceInput: '27',
  })

  assert.equal(view.elasticitySource, 'assumed')
  assert.equal(evaluation.simulation.assumptions.priceElasticity, DEFAULT_PRICE_ELASTICITY)
})

test('localizes names from each product own text without changing the workbench', () => {
  const view = workbenchFor(domainProduct({ category: { en: 'Cups & mugs' } }), [])

  const arabic = localizeWorkbenchProducts([view], 'ar')[0]
  const english = localizeWorkbenchProducts([view], 'en')[0]
  const unknown = localizeWorkbenchProducts([view], 'fr')[0]

  assert.equal(arabic.name, 'كوب حجري منقّط')
  // The category has no Arabic text, so the English text is used.
  assert.equal(arabic.category, 'Cups & mugs')
  assert.equal(english.name, 'Speckled Stoneware Mug')
  assert.equal(unknown.name, 'Speckled Stoneware Mug')
  assert.equal(view.name, 'Speckled Stoneware Mug')
  assert.notEqual(arabic, view)
})

test('rejects invalid input when localizing', () => {
  assert.throws(() => localizeWorkbenchProducts(null), TypeError)
  assert.throws(() => localizeWorkbenchProducts([null]), TypeError)
})
