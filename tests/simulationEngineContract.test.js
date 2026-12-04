import assert from 'node:assert/strict'
import test from 'node:test'
import {
  SimulationContractError,
  SimulationInputError,
  assertSimulationEngine,
  assertSimulationResult,
  runSimulationEngine,
  validateEngineInput,
  validateSimulationEngine,
  validateSimulationResult,
} from '../src/engines/simulationEngine.js'

function createResult(overrides = {}) {
  return {
    engine: {
      id: 'test.engine',
      version: '1.0.0',
    },
    current: { value: 10 },
    proposed: { value: 12 },
    changes: {
      value: {
        difference: 2,
        percentChange: 20,
        direction: 'increase',
      },
    },
    assumptions: { sample: true },
    warnings: [],
    ...overrides,
  }
}

function createEngine(overrides = {}) {
  return {
    id: 'test.engine',
    version: '1.0.0',
    supportedScopeTypes: ['product'],
    validate(inputs) {
      if (inputs && inputs.ok === true) {
        return { valid: true, errors: [] }
      }

      return {
        valid: false,
        errors: [{ field: 'inputs', code: 'invalid_input', message: 'Not ok.' }],
      }
    },
    run() {
      return createResult()
    },
    ...overrides,
  }
}

test('validates a well-formed simulation engine contract', () => {
  const engine = createEngine()

  assert.equal(validateSimulationEngine(engine).valid, true)
  assert.equal(assertSimulationEngine(engine), engine)
})

test('rejects engines missing required identity or methods', () => {
  const result = validateSimulationEngine({
    id: '',
    version: '',
    supportedScopeTypes: ['product', 42],
  })

  assert.equal(result.valid, false)

  const fields = result.errors.map((error) => error.field)
  assert.ok(fields.includes('engine.id'))
  assert.ok(fields.includes('engine.version'))
  assert.ok(fields.includes('engine.validate'))
  assert.ok(fields.includes('engine.run'))
  assert.ok(fields.includes('engine.supportedScopeTypes[1]'))

  assert.throws(() => assertSimulationEngine(null), SimulationContractError)
})

test('validates engine input validation results', () => {
  const engine = createEngine()

  assert.deepEqual(validateEngineInput(engine, { ok: true }), {
    valid: true,
    errors: [],
  })

  const invalid = validateEngineInput(engine, { ok: false })
  assert.equal(invalid.valid, false)
  assert.equal(invalid.errors[0].code, 'invalid_input')
})

test('treats a thrown validator as invalid input rather than an uncaught exception', () => {
  const engine = createEngine({
    validate() {
      throw new Error('validator exploded')
    },
  })

  const result = validateEngineInput(engine, {})
  assert.equal(result.valid, false)
  assert.equal(result.errors[0].code, 'validator_error')
})

test('runs a valid engine and returns a validated result', () => {
  const engine = createEngine()
  const result = runSimulationEngine(engine, { ok: true })

  assert.deepEqual(result, createResult())
})

test('runSimulationEngine rejects invalid inputs before execution', () => {
  const engine = createEngine()

  assert.throws(
    () => runSimulationEngine(engine, { ok: false }),
    (error) => {
      assert.ok(error instanceof SimulationInputError)
      assert.equal(error.code, 'SIMULATION_INPUT_INVALID')
      assert.equal(error.details[0].code, 'invalid_input')
      return true
    },
  )
})

test('runSimulationEngine rejects malformed or mismatched results', () => {
  const invalidResultEngine = createEngine({
    run() {
      return createResult({ warnings: 'none' })
    },
  })

  assert.throws(
    () => runSimulationEngine(invalidResultEngine, { ok: true }),
    SimulationContractError,
  )

  const mismatchedIdentityEngine = createEngine({
    run() {
      return createResult({
        engine: { id: 'other.engine', version: '1.0.0' },
      })
    },
  })

  assert.throws(
    () => runSimulationEngine(mismatchedIdentityEngine, { ok: true }),
    (error) => {
      assert.ok(error instanceof SimulationContractError)
      assert.equal(error.details[0].code, 'identity_mismatch')
      return true
    },
  )
})

test('validates result structure including metric changes and warnings', () => {
  assert.equal(validateSimulationResult(createResult()).valid, true)
  assert.equal(assertSimulationResult(createResult()).engine.id, 'test.engine')

  const invalid = validateSimulationResult(
    createResult({
      changes: {
        value: {
          difference: Number.NaN,
          percentChange: 20,
          direction: 'sideways',
        },
      },
    }),
  )

  assert.equal(invalid.valid, false)
  const fields = invalid.errors.map((error) => error.field)
  assert.ok(fields.includes('changes.value.difference'))
  assert.ok(fields.includes('changes.value.direction'))
})
