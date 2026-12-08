import assert from 'node:assert/strict'
import test from 'node:test'
import { DEFAULT_PRICE_ELASTICITY } from '../src/data/reference/coffeeBenchmark.js'
import {
  INITIAL_SIMULATION_RUN_STATE,
  clearSimulationError,
  getVisibleSimulationError,
  getVisibleSimulationResult,
  isSimulationResultStale,
  runSimulation,
} from '../src/features/simulation/domain/simulationRun.js'

const productA = {
  id: 'product-a',
  price: 100,
  unitCost: 40,
  monthlySales: 50,
  priceElasticity: -1.2,
}

const productB = {
  id: 'product-b',
  price: 20,
  unitCost: 5,
  monthlySales: 10,
  priceElasticity: -1.2,
}

test('explicit run state starts empty', () => {
  assert.deepEqual(INITIAL_SIMULATION_RUN_STATE, {
    result: null,
    errorCode: null,
    errorProductId: null,
    errorInput: null,
  })
  assert.equal(
    getVisibleSimulationResult(INITIAL_SIMULATION_RUN_STATE, productA.id),
    null,
  )
  assert.equal(
    getVisibleSimulationError(INITIAL_SIMULATION_RUN_STATE, productA.id, '100'),
    null,
  )
})

test('changing the input does not recalculate or replace the stored result', () => {
  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '120',
  })
  const stored = getVisibleSimulationResult(state, productA.id)

  // The component only changes its input prop on edit; this module is not called.
  // Reading the same state again must return the exact same executed result.
  const afterEdit = getVisibleSimulationResult(state, productA.id)

  assert.equal(afterEdit, stored)
  assert.equal(afterEdit.proposed.price, 120)
  assert.equal(isSimulationResultStale(state, productA, '150'), true)
  assert.equal(isSimulationResultStale(state, productA, '120.0'), false)
  assert.equal(isSimulationResultStale(state, productA, ''), true)
})

test('a failed run displays its error for the matching input', () => {
  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '0',
  })

  assert.equal(
    getVisibleSimulationError(state, productA.id, '0'),
    'non_positive',
  )
  assert.equal(state.errorInput, '0')
})

test('an external input change hides the obsolete error', () => {
  let state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '120',
  })
  const stored = getVisibleSimulationResult(state, productA.id)

  state = runSimulation(state, {
    product: productA,
    proposedPriceInput: '0',
  })

  assert.equal(
    getVisibleSimulationError(state, productA.id, '0'),
    'non_positive',
  )
  // DashboardPage can reset the proposed-price prop without calling the
  // simulator's handlers; the stale error must not be displayed.
  assert.equal(getVisibleSimulationError(state, productA.id, '100'), null)
  assert.equal(state.errorCode, 'non_positive')
  assert.equal(getVisibleSimulationResult(state, productA.id), stored)
})

test('returning to the failed input shows its error again', () => {
  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '0',
  })

  assert.equal(getVisibleSimulationError(state, productA.id, '75'), null)
  assert.equal(
    getVisibleSimulationError(state, productA.id, '0'),
    'non_positive',
  )
  // Product scoping still applies.
  assert.equal(getVisibleSimulationError(state, productB.id, '0'), null)
})

test('reading a changed input never executes or replaces the stored result', () => {
  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '120',
  })
  const stored = getVisibleSimulationResult(state, productA.id)

  // The component only passes the new value to pure selectors; nothing here
  // may recalculate the simulation or rewrite the snapshot.
  assert.equal(isSimulationResultStale(state, productA, '150'), true)
  assert.equal(getVisibleSimulationError(state, productA.id, '150'), null)
  assert.equal(getVisibleSimulationResult(state, productA.id), stored)
  assert.equal(state.result.inputSnapshot.proposedPrice, 120)
})

test('a successful run stores an immutable snapshot of every effective input', () => {
  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '120',
  })

  assert.deepEqual(state.result.inputSnapshot, {
    productId: 'product-a',
    currentPrice: 100,
    unitCost: 40,
    currentQuantity: 50,
    priceElasticity: -1.2,
    proposedPrice: 120,
  })
  assert.equal(Object.isFrozen(state.result.inputSnapshot), true)
})

test('unchanged inputs are not stale', () => {
  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '120',
  })

  assert.equal(isSimulationResultStale(state, productA, '120'), false)
  assert.equal(isSimulationResultStale(state, { ...productA }, '120'), false)
  assert.equal(isSimulationResultStale(state, productA, '120.00'), false)
})

test('changing any single calculation input marks the result stale', () => {
  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '120',
  })

  assert.equal(isSimulationResultStale(state, productA, '121'), true)
  assert.equal(
    isSimulationResultStale(state, { ...productA, price: 101 }, '120'),
    true,
  )
  assert.equal(
    isSimulationResultStale(state, { ...productA, unitCost: 41 }, '120'),
    true,
  )
  assert.equal(
    isSimulationResultStale(state, { ...productA, monthlySales: 51 }, '120'),
    true,
  )
  assert.equal(
    isSimulationResultStale(state, { ...productA, priceElasticity: -1.1 }, '120'),
    true,
  )
  // A different product id hides the result rather than marking it stale.
  assert.equal(
    isSimulationResultStale(state, { ...productA, id: 'other' }, '120'),
    false,
  )
})

test('records invalid supplied elasticity as a structured run error', () => {
  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: { ...productA, priceElasticity: 23 },
    proposedPriceInput: '120',
  })

  assert.equal(state.errorCode, 'invalid_elasticity')
  assert.equal(
    getVisibleSimulationError(state, productA.id, '120'),
    'invalid_elasticity',
  )
  assert.equal(getVisibleSimulationResult(state, productA.id), null)
})

test('default elasticity is stored and compared as the effective value', () => {
  const product = {
    id: 'no-elasticity',
    price: 100,
    unitCost: 40,
    monthlySales: 50,
  }
  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product,
    proposedPriceInput: '120',
  })

  assert.equal(
    state.result.inputSnapshot.priceElasticity,
    DEFAULT_PRICE_ELASTICITY,
  )
  assert.equal(isSimulationResultStale(state, product, '120'), false)
  // An explicit value equal to the default is not a change.
  assert.equal(
    isSimulationResultStale(state, { ...product, priceElasticity: -1.2 }, '120'),
    false,
  )
  assert.equal(
    isSimulationResultStale(state, { ...product, priceElasticity: -0.8 }, '120'),
    true,
  )
})

test('running executes with the latest input values', () => {
  let state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '120',
  })
  assert.equal(getVisibleSimulationResult(state, productA.id).proposed.price, 120)

  state = runSimulation(state, {
    product: productA,
    proposedPriceInput: '140',
  })

  const result = getVisibleSimulationResult(state, productA.id)
  assert.equal(result.proposed.price, 140)
  assert.equal(isSimulationResultStale(state, productA, '140'), false)
})

test('a failed run preserves the last successful result', () => {
  let state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '120',
  })
  const before = getVisibleSimulationResult(state, productA.id)

  const invalidInputs = [
    ['', 'empty'],
    ['not-a-number', 'not_a_number'],
    ['0', 'non_positive'],
    ['-5', 'non_positive'],
  ]

  for (const [input, errorCode] of invalidInputs) {
    state = runSimulation(state, {
      product: productA,
      proposedPriceInput: input,
    })

    assert.equal(getVisibleSimulationResult(state, productA.id), before)
    assert.equal(
      getVisibleSimulationError(state, productA.id, input),
      errorCode,
    )
  }
})

test('a failed first run leaves the result empty', () => {
  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: 'bad',
  })

  assert.equal(getVisibleSimulationResult(state, productA.id), null)
  assert.equal(
    getVisibleSimulationError(state, productA.id, 'bad'),
    'not_a_number',
  )
})

test('errors are scoped to the product that produced them', () => {
  const state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: 'bad',
  })

  assert.equal(
    getVisibleSimulationError(state, productA.id, 'bad'),
    'not_a_number',
  )
  assert.equal(getVisibleSimulationError(state, productB.id, 'bad'), null)
  assert.equal(getVisibleSimulationResult(state, productB.id), null)
})

test('product changes never expose another product result', () => {
  let state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '120',
  })

  assert.equal(getVisibleSimulationResult(state, productB.id), null)
  assert.equal(isSimulationResultStale(state, productB, '120'), false)

  state = runSimulation(state, {
    product: productB,
    proposedPriceInput: '25',
  })

  assert.equal(getVisibleSimulationResult(state, productA.id), null)
  assert.equal(getVisibleSimulationResult(state, productB.id).proposed.price, 25)
})

test('clearing an error keeps the last successful result', () => {
  let state = runSimulation(INITIAL_SIMULATION_RUN_STATE, {
    product: productA,
    proposedPriceInput: '120',
  })
  const before = getVisibleSimulationResult(state, productA.id)

  state = runSimulation(state, {
    product: productA,
    proposedPriceInput: 'bad',
  })
  assert.equal(
    getVisibleSimulationError(state, productA.id, 'bad'),
    'not_a_number',
  )

  state = clearSimulationError(state)

  assert.equal(getVisibleSimulationError(state, productA.id, 'bad'), null)
  assert.equal(getVisibleSimulationResult(state, productA.id), before)
})
