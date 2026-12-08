import assert from 'node:assert/strict'
import test from 'node:test'
import { formatCurrency } from '../src/utils/formatCurrency.js'

test('formats currency to two fraction digits by default', () => {
  assert.equal(formatCurrency(28), '$28.00')
  assert.equal(formatCurrency(5.5), '$5.50')
})

test('supports a selected currency and whole-dollar display', () => {
  assert.equal(
    formatCurrency(24908.4, { currency: 'USD', maximumFractionDigits: 0 }),
    '$24,908',
  )
})

test('uses compact then scientific notation for very large amounts', () => {
  assert.equal(formatCurrency(1234567, { currency: 'USD' }), '$1.2M')
  assert.equal(formatCurrency(1e30, { currency: 'USD' }), '$1E30')
})

test('can force standard notation for the exact value', () => {
  assert.equal(
    formatCurrency(1234567, { currency: 'USD', notation: 'standard' }),
    '$1,234,567.00',
  )
})

test('shows non-zero sub-cent amounts honestly instead of zero', () => {
  assert.equal(formatCurrency(-0.001), '-<$0.01')
  assert.equal(formatCurrency(0.001), '<$0.01')
  assert.equal(formatCurrency(0), '$0.00')
  assert.equal(formatCurrency(-12.34), '-$12.34')
  assert.equal(formatCurrency(-1234.56), '-$1,234.56')
})

test('rejects non-finite currency amounts and invalid precision', () => {
  assert.throws(() => formatCurrency(Number.NaN), TypeError)
  assert.throws(() => formatCurrency(Infinity), TypeError)
  assert.throws(() => formatCurrency(1, { maximumFractionDigits: -1 }), RangeError)
})
