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

test('rejects non-finite currency amounts and invalid precision', () => {
  assert.throws(() => formatCurrency(Number.NaN), TypeError)
  assert.throws(() => formatCurrency(Infinity), TypeError)
  assert.throws(() => formatCurrency(1, { maximumFractionDigits: -1 }), RangeError)
})
