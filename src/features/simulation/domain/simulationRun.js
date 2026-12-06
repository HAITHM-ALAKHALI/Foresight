import { DEFAULT_PRICE_ELASTICITY } from '../../../data/reference/coffeeBenchmark.js'
import { evaluatePriceSimulation } from './simulatePriceChange.js'

// Explicit simulation execution. Editable inputs live outside this module; this
// module only stores the last successfully executed result, the input snapshot
// that produced it, and any error from the most recent run attempt.

export const INITIAL_SIMULATION_RUN_STATE = Object.freeze({
  result: null,
  errorCode: null,
  errorProductId: null,
  errorInput: null,
})

function parseInputNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }

  const trimmed = String(value ?? '').trim()

  if (trimmed === '') {
    return null
  }

  const parsed = Number(trimmed)

  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Canonical form of the proposed-price input used to decide whether a stored
 * validation error still describes the current input. Trimming makes the
 * simulator's own edits and DashboardPage's resets compare consistently.
 */
function normalizeProposedPriceInput(value) {
  if (typeof value === 'string') {
    return value.trim()
  }

  if (value === null || value === undefined) {
    return ''
  }

  return String(value)
}

/**
 * Executes the pricing simulation for one explicit run. Returns a plain
 * outcome; it never mutates state and is the only place the run state module
 * calls the pricing calculation.
 */
export function executeSimulation({ product, proposedPriceInput }) {
  const evaluation = evaluatePriceSimulation({ product, proposedPriceInput })
  const productId = product?.id ?? null

  if (!evaluation.isValid) {
    return {
      ok: false,
      productId,
      input: normalizeProposedPriceInput(proposedPriceInput),
      errorCode: evaluation.errorCode,
    }
  }

  const { current, proposed, assumptions } = evaluation.simulation
  const inputSnapshot = Object.freeze({
    productId,
    currentPrice: current.price,
    unitCost: current.unitCost,
    currentQuantity: current.quantity,
    priceElasticity: assumptions.priceElasticity,
    proposedPrice: proposed.price,
  })

  return {
    ok: true,
    productId,
    result: {
      inputSnapshot,
      simulation: evaluation.simulation,
    },
  }
}

/**
 * Applies a run outcome. A failed attempt records the error but keeps the last
 * successful result so stale results are not replaced by invalid input.
 */
export function applySimulationOutcome(state, outcome) {
  if (!outcome.ok) {
    return {
      ...state,
      errorCode: outcome.errorCode,
      errorProductId: outcome.productId,
      errorInput: outcome.input,
    }
  }

  return {
    result: outcome.result,
    errorCode: null,
    errorProductId: null,
    errorInput: null,
  }
}

/**
 * The submit handler's single execution path: execute now, then store the
 * result. Tests call this directly to cover the button's behavior.
 */
export function runSimulation(state, { product, proposedPriceInput }) {
  return applySimulationOutcome(
    state,
    executeSimulation({ product, proposedPriceInput }),
  )
}

export function clearSimulationError(state) {
  if (
    state.errorCode === null &&
    state.errorProductId === null &&
    state.errorInput === null
  ) {
    return state
  }

  return {
    ...state,
    errorCode: null,
    errorProductId: null,
    errorInput: null,
  }
}

/** Results are only visible for the product they were run for. */
export function getVisibleSimulationResult(state, productId) {
  const snapshot = state.result?.inputSnapshot

  if (!snapshot || snapshot.productId !== productId) {
    return null
  }

  return state.result.simulation
}

/**
 * Errors are only visible for the product and the exact proposed-price input
 * that produced them. DashboardPage can reset the product/price props without
 * calling the simulator, so visibility must depend on the current input, not
 * on a state-clearing side effect.
 */
export function getVisibleSimulationError(
  state,
  productId,
  proposedPriceInput,
) {
  if (
    state.errorCode === null ||
    state.errorProductId === null ||
    state.errorProductId !== productId
  ) {
    return null
  }

  if (state.errorInput !== normalizeProposedPriceInput(proposedPriceInput)) {
    return null
  }

  return state.errorCode
}

/**
 * The effective calculation inputs for the current product and proposed price.
 * Mirrors evaluatePriceSimulation, including the default elasticity.
 */
function getCurrentCalculationInputs(product, proposedPriceInput) {
  return {
    productId: product?.id ?? null,
    currentPrice: product?.price ?? null,
    unitCost: product?.unitCost ?? null,
    currentQuantity: product?.monthlySales ?? null,
    priceElasticity: product?.priceElasticity ?? DEFAULT_PRICE_ELASTICITY,
    proposedPrice: parseInputNumber(proposedPriceInput),
  }
}

const CALCULATION_INPUT_FIELDS = [
  'productId',
  'currentPrice',
  'unitCost',
  'currentQuantity',
  'priceElasticity',
  'proposedPrice',
]

function hasSameInputs(stored, current) {
  return CALCULATION_INPUT_FIELDS.every((field) =>
    Object.is(stored[field], current[field]),
  )
}

/**
 * True when any effective calculation input differs from the snapshot that
 * produced the visible result. Invalid/empty input also counts as changed.
 */
export function isSimulationResultStale(state, product, proposedPriceInput) {
  const snapshot = state.result?.inputSnapshot

  if (!snapshot) {
    return false
  }

  // A result belonging to another product is hidden by
  // getVisibleSimulationResult, so it is not "stale".
  if (snapshot.productId !== (product?.id ?? null)) {
    return false
  }

  return !hasSameInputs(
    snapshot,
    getCurrentCalculationInputs(product, proposedPriceInput),
  )
}
