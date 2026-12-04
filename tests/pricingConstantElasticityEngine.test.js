import assert from 'node:assert/strict'
import test from 'node:test'
import { demonstrationScenario, products } from '../src/data/products.js'
import { store } from '../src/data/store.js'
import {
  adaptLegacyBenchmark,
  adaptLegacyBusiness,
  adaptLegacyProducts,
} from '../src/data/adapters/index.js'
import {
  PRICING_ENGINE_ID,
  PRICING_ENGINE_IDENTITY,
  PRICING_ENGINE_VERSION,
  pricingConstantElasticityEngine,
  runSimulationEngine,
  validateSimulationEngine,
  validateSimulationResult,
} from '../src/engines/index.js'
import {
  SimulationInputError,
  validateEngineInput,
} from '../src/engines/simulationEngine.js'
import { simulatePriceChange } from '../src/features/simulation/domain/simulatePriceChange.js'

function toLegacyInput(
  productLike,
  proposedPrice,
  { includeElasticity = true, currentQuantity = productLike.monthlySales } = {},
) {
  const currentPrice =
    typeof productLike.price === 'number'
      ? productLike.price
      : productLike.price.amount
  const unitCost =
    typeof productLike.unitCost === 'number'
      ? productLike.unitCost
      : productLike.unitCost.amount

  const input = {
    currentPrice,
    unitCost,
    currentQuantity,
    proposedPrice,
  }

  if (includeElasticity) {
    input.priceElasticity = productLike.priceElasticity
  }

  return input
}

test('pricing engine satisfies the generic engine contract', () => {
  assert.equal(validateSimulationEngine(pricingConstantElasticityEngine).valid, true)
  assert.equal(pricingConstantElasticityEngine.id, PRICING_ENGINE_ID)
  assert.equal(pricingConstantElasticityEngine.version, PRICING_ENGINE_VERSION)
  assert.deepEqual(PRICING_ENGINE_IDENTITY, {
    id: PRICING_ENGINE_ID,
    version: PRICING_ENGINE_VERSION,
  })
})

test('pricing engine reproduces the existing Coffee reference case exactly', () => {
  const benchmark = adaptLegacyBenchmark(demonstrationScenario)
  const input = toLegacyInput(benchmark, benchmark.suggestedPrice.amount, {
    currentQuantity: demonstrationScenario.monthlySales,
  })
  const legacy = simulatePriceChange(input)
  const result = runSimulationEngine(pricingConstantElasticityEngine, input)

  assert.deepEqual(result.current, legacy.current)
  assert.deepEqual(result.proposed, legacy.proposed)
  assert.deepEqual(result.changes, legacy.changes)
  assert.deepEqual(result.assumptions, legacy.assumptions)
  assert.equal(result.engine.id, PRICING_ENGINE_ID)
  assert.equal(result.engine.version, PRICING_ENGINE_VERSION)
  assert.deepEqual(result.warnings, [])

  assert.equal(result.current.revenue, 50000)
  assert.equal(result.current.grossProfit, 20000)
  assert.equal(result.current.profitMargin, 40)
  assert.equal(result.assumptions.priceElasticity, -1.2)
})

test('pricing engine is equivalent to simulatePriceChange for every catalog product', () => {
  const business = adaptLegacyBusiness(store)
  const adaptedProducts = adaptLegacyProducts(products, business)

  adaptedProducts.forEach((product, index) => {
    const input = toLegacyInput(product, product.suggestedPrice.amount, {
      currentQuantity: products[index].monthlySales,
    })
    const legacy = simulatePriceChange(input)
    const result = runSimulationEngine(pricingConstantElasticityEngine, input)

    assert.deepEqual(result.current, legacy.current)
    assert.deepEqual(result.proposed, legacy.proposed)
    assert.deepEqual(result.changes, legacy.changes)
    assert.deepEqual(result.assumptions, legacy.assumptions)
    assert.equal(result.proposed.quantity, legacy.proposed.quantity)
    assert.equal(result.proposed.revenue, legacy.proposed.revenue)
    assert.equal(result.proposed.grossProfit, legacy.proposed.grossProfit)
  })
})

test('pricing engine preserves the existing default elasticity when omitted', () => {
  const product = products[0]
  const input = toLegacyInput(product, 32, { includeElasticity: false })
  const legacy = simulatePriceChange(input)
  const result = runSimulationEngine(pricingConstantElasticityEngine, input)

  assert.equal(result.assumptions.priceElasticity, -1.2)
  assert.deepEqual(result.current, legacy.current)
  assert.deepEqual(result.proposed, legacy.proposed)
  assert.deepEqual(result.changes, legacy.changes)
})

test('pricing engine validation rejects invalid inputs without throwing', () => {
  const invalidInputs = [
    null,
    {},
    {
      currentPrice: 0,
      unitCost: 5,
      currentQuantity: 10,
      proposedPrice: 12,
    },
    {
      currentPrice: 10,
      unitCost: -1,
      currentQuantity: 10,
      proposedPrice: 12,
    },
    {
      currentPrice: 10,
      unitCost: 5,
      currentQuantity: 10,
      proposedPrice: '12',
    },
  ]

  invalidInputs.forEach((inputs) => {
    const result = validateEngineInput(pricingConstantElasticityEngine, inputs)
    assert.equal(result.valid, false)
    assert.equal(result.errors.length > 0, true)
  })
})

test('pricing engine run keeps the legacy error behavior for invalid input', () => {
  assert.throws(
    () =>
      pricingConstantElasticityEngine.run({
        currentPrice: 0,
        unitCost: 5,
        currentQuantity: 10,
        proposedPrice: 12,
      }),
    RangeError,
  )
})

test('runSimulationEngine reports invalid pricing inputs as SimulationInputError', () => {
  assert.throws(
    () =>
      runSimulationEngine(pricingConstantElasticityEngine, {
        currentPrice: 10,
        unitCost: 5,
        currentQuantity: 10,
        proposedPrice: 0,
      }),
    (error) => {
      assert.ok(error instanceof SimulationInputError)
      assert.equal(error.details[0].code, 'out_of_range')
      return true
    },
  )
})

test('pricing engine result passes generic result validation', () => {
  const input = toLegacyInput(products[0], 32)
  const result = pricingConstantElasticityEngine.run(input)

  assert.equal(validateSimulationResult(result).valid, true)
})
