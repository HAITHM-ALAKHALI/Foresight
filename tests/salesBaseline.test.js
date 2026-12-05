import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ADEQUATE_DAYS,
  AVG_DAYS_PER_MONTH,
  BASELINE_UNITS_BASIS,
  MIN_COVERAGE_RATIO,
  MIN_OBSERVED_DAYS,
  computeSalesBaseline,
  hasWarning,
} from '../src/features/simulation/domain/salesBaseline.js'

const PRODUCT_ID = 'product-1'
const MS_PER_DAY = 86400000

function salesRecord({
  id,
  start,
  end,
  granularity = 'month',
  unitsSold,
  returnsUnits,
  productId = PRODUCT_ID,
}) {
  const record = {
    id,
    businessId: 'business-1',
    productId,
    period: { start, end, granularity },
    unitsSold,
  }

  if (returnsUnits !== undefined) {
    record.returnsUnits = returnsUnits
  }

  return record
}

function dayNumber(isoDate) {
  return Date.parse(`${isoDate}T00:00:00Z`) / MS_PER_DAY
}

function addDays(isoDate, days) {
  return new Date((dayNumber(isoDate) + days) * MS_PER_DAY)
    .toISOString()
    .slice(0, 10)
}

function dailyRecords({ start, count, unitsSold, idPrefix = 'day' }) {
  return Array.from({ length: count }, (_, index) => {
    const day = addDays(start, index)
    return salesRecord({
      id: `${idPrefix}-${index + 1}`,
      start: day,
      end: day,
      granularity: 'day',
      unitsSold,
    })
  })
}

function weeklyRecords({ start, count, unitsSold, idPrefix = 'week' }) {
  return Array.from({ length: count }, (_, index) => {
    const firstDay = addDays(start, index * 7)
    return salesRecord({
      id: `${idPrefix}-${index + 1}`,
      start: firstDay,
      end: addDays(firstDay, 6),
      granularity: 'week',
      unitsSold,
    })
  })
}

function warningCodes(baseline) {
  return baseline.warnings.map((warning) => warning.code)
}

function assertClose(actual, expected, tolerance = 1e-9) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)),
    `${actual} is not close to ${expected}`,
  )
}

test('publishes the documented confidence thresholds', () => {
  assert.equal(MIN_OBSERVED_DAYS, 28)
  assert.equal(ADEQUATE_DAYS, 89)
  assert.equal(MIN_COVERAGE_RATIO, 0.75)
  assert.equal(AVG_DAYS_PER_MONTH, 365.2425 / 12)
})

test('treats one calendar-aligned monthly record as exactly one monthly observation', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 300 }),
  ])

  assert.equal(baseline.productId, null)
  assert.equal(baseline.monthlyUnits, 300)
  assert.equal(baseline.confidence, 'low')
  assert.deepEqual(warningCodes(baseline), ['limited_history'])
  assert.equal(baseline.unitsBasis, BASELINE_UNITS_BASIS)
  assert.deepEqual(baseline.totals, {
    recordCount: 1,
    unitsSold: 300,
    returnsUnits: 0,
    observedDays: 31,
    observedMonths: 1,
  })
  assert.deepEqual(baseline.coverage, {
    earliest: '2024-01-01',
    latest: '2024-01-31',
    spanDays: 31,
    spanMonths: 31 / AVG_DAYS_PER_MONTH,
    coverageRatio: 1,
    granularities: ['month'],
  })
})

test('counts every calendar month as one month regardless of its length', () => {
  assert.equal(
    computeSalesBaseline([
      salesRecord({ id: 'feb-2023', start: '2023-02-01', end: '2023-02-28', unitsSold: 100 }),
    ]).monthlyUnits,
    100,
  )
  assert.equal(
    computeSalesBaseline([
      salesRecord({ id: 'feb-2024', start: '2024-02-01', end: '2024-02-29', unitsSold: 200 }),
    ]).monthlyUnits,
    200,
  )
  assert.equal(
    computeSalesBaseline([
      salesRecord({ id: 'dec', start: '2023-12-01', end: '2023-12-31', unitsSold: 310 }),
    ]).monthlyUnits,
    310,
  )
})

test('returns an adequate baseline for three consecutive monthly records', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 90 }),
    salesRecord({ id: 'feb', start: '2024-02-01', end: '2024-02-29', unitsSold: 120 }),
    salesRecord({ id: 'mar', start: '2024-03-01', end: '2024-03-31', unitsSold: 150 }),
  ])

  // Duration weighted: 360 units / 3 observed months = 120 exactly.
  assert.equal(baseline.monthlyUnits, 120)
  assert.equal(baseline.confidence, 'adequate')
  assert.deepEqual(baseline.warnings, [])
  assert.equal(baseline.totals.observedDays, 91)
  assert.equal(baseline.totals.observedMonths, 3)
  assert.equal(baseline.coverage.coverageRatio, 1)
})

test('reports a low-confidence baseline for two monthly records', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 100 }),
    salesRecord({ id: 'feb', start: '2024-02-01', end: '2024-02-29', unitsSold: 200 }),
  ])

  assert.equal(baseline.monthlyUnits, 150)
  assert.equal(baseline.confidence, 'low')
  assert.deepEqual(warningCodes(baseline), ['limited_history'])
})

test('weights records by observed duration instead of averaging per-record estimates', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 300 }),
    ...dailyRecords({ start: '2024-02-01', count: 3, unitsSold: 10 }),
  ])

  // Duration weighted: 330 units / (1 month + 3 days) = 330 / (1 + 3 / 30.436875) = 300.39.
  // An unweighted mean of the four normalized records would give 303.28,
  // letting three daily records carry three quarters of the weight.
  const weighted = 330 / (1 + 3 / AVG_DAYS_PER_MONTH)
  const unweighted = (300 + 3 * 10 * AVG_DAYS_PER_MONTH) / 4

  assertClose(baseline.monthlyUnits, weighted)
  assert.ok(Math.abs(baseline.monthlyUnits - unweighted) > 1)
  assert.equal(baseline.confidence, 'low')
  assert.deepEqual(warningCodes(baseline), [
    'mixed_granularity',
    'limited_history',
  ])
})

test('does not let many short records outweigh a monthly record', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 300 }),
    ...dailyRecords({ start: '2024-02-01', count: 28, unitsSold: 5 }),
  ])

  // Duration weighted: 440 units / (1 month + 28 days) = 229.18.
  // An unweighted mean over 29 records would give 157.28.
  const weighted = 440 / (1 + 28 / AVG_DAYS_PER_MONTH)
  const unweighted = (300 + 28 * 5 * AVG_DAYS_PER_MONTH) / 29

  assertClose(baseline.monthlyUnits, weighted)
  assert.ok(Math.abs(baseline.monthlyUnits - unweighted) > 50)
  assert.equal(baseline.totals.observedDays, 59)
  assert.equal(baseline.confidence, 'low')
})

test('normalizes thirteen weekly records by their actual duration', () => {
  const baseline = computeSalesBaseline(
    weeklyRecords({ start: '2024-01-01', count: 13, unitsSold: 10 }),
  )

  // 130 units over 91 observed days = 130 / (91 / 30.436875) = 43.48 per month.
  assertClose(baseline.monthlyUnits, 130 / (91 / AVG_DAYS_PER_MONTH))
  assert.equal(baseline.totals.observedDays, 91)
  assert.equal(baseline.coverage.spanDays, 91)
  assert.equal(baseline.confidence, 'adequate')
  assert.deepEqual(baseline.warnings, [])
  assert.deepEqual(baseline.coverage.granularities, ['week'])
})

test('normalizes daily records by their actual duration', () => {
  const baseline = computeSalesBaseline(
    dailyRecords({ start: '2024-02-01', count: 28, unitsSold: 1 }),
  )

  // 28 units over 28 days is one average month of demand.
  assertClose(baseline.monthlyUnits, 28 / (28 / AVG_DAYS_PER_MONTH))
  assert.equal(baseline.totals.observedDays, 28)
  assert.equal(baseline.confidence, 'low')
  assert.deepEqual(warningCodes(baseline), ['limited_history'])
})

test('does not classify three daily records as monthly history', () => {
  const baseline = computeSalesBaseline(
    dailyRecords({ start: '2024-02-01', count: 3, unitsSold: 10 }),
  )

  // Three days cannot be scaled to a month without extrapolating far beyond
  // the observation, so no automatic estimate is offered.
  assert.equal(baseline.monthlyUnits, null)
  assert.equal(baseline.confidence, 'none')
  assert.deepEqual(warningCodes(baseline), ['insufficient_history'])
  assert.equal(baseline.totals.unitsSold, 30)
  assert.equal(baseline.totals.observedDays, 3)
})

test('requires at least 28 observed days before offering any estimate', () => {
  const short = computeSalesBaseline(
    dailyRecords({ start: '2024-02-01', count: 27, unitsSold: 1 }),
  )
  const shortestMonth = computeSalesBaseline(
    dailyRecords({ start: '2024-02-01', count: 28, unitsSold: 1 }),
  )

  assert.equal(short.monthlyUnits, null)
  assert.equal(short.confidence, 'none')
  assert.equal(shortestMonth.confidence, 'low')
  assert.equal(typeof shortestMonth.monthlyUnits, 'number')
})

test('rejects overlapping periods', () => {
  const monthlyAndDaily = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 300 }),
    salesRecord({
      id: 'jan-15',
      start: '2024-01-15',
      end: '2024-01-15',
      granularity: 'day',
      unitsSold: 10,
    }),
  ])

  assert.equal(monthlyAndDaily.monthlyUnits, null)
  assert.equal(monthlyAndDaily.confidence, 'none')
  // The mixed-granularity note is informational; the overlap is what invalidates.
  assert.deepEqual(monthlyAndDaily.warnings, [
    { code: 'overlapping_periods', recordIds: ['jan', 'jan-15'] },
    { code: 'mixed_granularity', recordIds: [] },
  ])

  const sharedDay = computeSalesBaseline([
    salesRecord({ id: 'a', start: '2024-01-01', end: '2024-01-07', granularity: 'week', unitsSold: 10 }),
    salesRecord({ id: 'b', start: '2024-01-07', end: '2024-01-13', granularity: 'week', unitsSold: 10 }),
  ])
  assert.deepEqual(warningCodes(sharedDay), ['overlapping_periods'])
  assert.equal(sharedDay.monthlyUnits, null)
})

test('does not treat adjacent periods as overlapping', () => {
  const monthly = computeSalesBaseline([
    salesRecord({ id: 'dec', start: '2023-12-01', end: '2023-12-31', unitsSold: 300 }),
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 330 }),
  ])
  assert.deepEqual(monthly.warnings.filter((w) => w.code.endsWith('_periods') || w.code === 'duplicate_period'), [])
  assert.equal(monthly.monthlyUnits, 315)

  // Back to back weeks share no day.
  const weekly = computeSalesBaseline(
    weeklyRecords({ start: '2024-01-01', count: 3, unitsSold: 10 }),
  )
  assert.ok(!hasWarning(weekly, 'overlapping_periods'))
  assert.ok(!hasWarning(weekly, 'duplicate_period'))
})

test('rejects duplicate periods and reports every record involved', () => {
  const duplicates = computeSalesBaseline([
    salesRecord({ id: 'a', start: '2024-01-01', end: '2024-01-31', unitsSold: 300 }),
    salesRecord({ id: 'c', start: '2024-01-01', end: '2024-01-31', unitsSold: 300 }),
    salesRecord({ id: 'b', start: '2024-01-01', end: '2024-01-31', unitsSold: 300 }),
  ])

  assert.equal(duplicates.monthlyUnits, null)
  assert.equal(duplicates.confidence, 'none')
  assert.deepEqual(duplicates.warnings, [
    { code: 'duplicate_period', recordIds: ['a', 'b', 'c'] },
  ])
  assert.ok(!hasWarning(duplicates, 'overlapping_periods'))
})

test('never treats missing periods as zero demand', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 300 }),
    salesRecord({ id: 'mar', start: '2024-03-01', end: '2024-03-31', unitsSold: 300 }),
  ])

  // February was never recorded. It is not zero: the estimate stays 300.
  assert.equal(baseline.monthlyUnits, 300)
  assert.equal(baseline.totals.observedDays, 62)
  assert.equal(baseline.coverage.spanDays, 91)
  assertClose(baseline.coverage.coverageRatio, 62 / 91)
  assert.equal(baseline.confidence, 'low')
  assert.deepEqual(warningCodes(baseline), ['limited_history', 'sparse_history'])
})

test('counts an explicitly recorded zero as observed zero demand', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 100 }),
    salesRecord({ id: 'feb', start: '2024-02-01', end: '2024-02-29', unitsSold: 0 }),
  ])

  assert.equal(baseline.monthlyUnits, 50)
  assert.ok(!hasWarning(baseline, 'sparse_history'))
  assert.ok(!hasWarning(baseline, 'zero_observed_demand'))
})

test('flags and normalizes a monthly record that is not a calendar month', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'rolling', start: '2024-01-15', end: '2024-02-14', unitsSold: 310 }),
  ])

  assert.equal(hasWarning(baseline, 'period_span_mismatch'), true)
  assert.deepEqual(baseline.warnings[0].recordIds, ['rolling'])
  // 31 observed days, not one calendar month.
  assertClose(baseline.totals.observedMonths, 31 / AVG_DAYS_PER_MONTH)
  assertClose(baseline.monthlyUnits, 310 / (31 / AVG_DAYS_PER_MONTH))
  assert.equal(baseline.confidence, 'low')
})

test('counts a record aligned to several calendar months by its exact months', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'quarter', start: '2024-01-01', end: '2024-03-31', unitsSold: 900 }),
  ])

  assert.equal(hasWarning(baseline, 'period_span_mismatch'), false)
  assert.equal(baseline.totals.observedMonths, 3)
  assert.equal(baseline.monthlyUnits, 300)
  assert.equal(baseline.confidence, 'adequate')
})

test('keeps inconsistent records but caps confidence when they are present', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 300 }),
    salesRecord({ id: 'feb', start: '2024-02-01', end: '2024-02-29', unitsSold: 300 }),
    salesRecord({ id: 'mar', start: '2024-03-01', end: '2024-03-31', unitsSold: 300 }),
    // Declared as a month but only half of April was observed.
    salesRecord({ id: 'apr', start: '2024-04-01', end: '2024-04-15', unitsSold: 150 }),
  ])

  // 1050 units / (3 months + 15 days) = 300.61. The half month is weighted by
  // its 15 days instead of counting as a whole month.
  assertClose(baseline.monthlyUnits, 1050 / (3 + 15 / AVG_DAYS_PER_MONTH))
  assert.equal(baseline.totals.observedDays, 106)
  assert.equal(baseline.confidence, 'low')
  assert.deepEqual(warningCodes(baseline), ['period_span_mismatch'])
})

test('accepts six to eight day weekly records and flags other weekly spans', () => {
  const week = (id, start, days) =>
    salesRecord({ id, start, end: addDays(start, days - 1), granularity: 'week', unitsSold: 10 })

  for (const days of [6, 7, 8]) {
    const baseline = computeSalesBaseline([week(`w${days}`, '2024-01-01', days)])
    assert.ok(!hasWarning(baseline, 'period_span_mismatch'), `${days} days`)
  }

  for (const days of [5, 9]) {
    const baseline = computeSalesBaseline([week(`w${days}`, '2024-01-01', days)])
    assert.ok(hasWarning(baseline, 'period_span_mismatch'), `${days} days`)
    // The actual duration is still used: units per day scaled to a month.
    assert.equal(baseline.totals.observedDays, days)
  }
})

test('flags a daily record that spans more than one day', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'd', start: '2024-01-01', end: '2024-01-02', granularity: 'day', unitsSold: 20 }),
  ])

  assert.deepEqual(warningCodes(baseline), ['period_span_mismatch', 'insufficient_history'])
})

test('reports mixed granularity without lowering confidence on its own', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 310 }),
    // Four seven-day records covering February 2024.
    ...weeklyRecords({ start: '2024-02-01', count: 4, unitsSold: 7, idPrefix: 'feb-week' }),
    salesRecord({ id: 'mar', start: '2024-03-01', end: '2024-03-31', unitsSold: 300 }),
    salesRecord({ id: 'apr', start: '2024-04-01', end: '2024-04-30', unitsSold: 300 }),
  ])

  assert.equal(baseline.confidence, 'adequate')
  assert.deepEqual(warningCodes(baseline), ['mixed_granularity'])
  // 938 units / (3 calendar months + 28 days) = 239.29 per month.
  assertClose(baseline.monthlyUnits, 938 / (3 + 28 / AVG_DAYS_PER_MONTH))
  assert.deepEqual(baseline.coverage.granularities, ['month', 'week'])
})

test('reports sparse history when less than 75% of the span is observed', () => {
  const firstBlock = weeklyRecords({ start: '2024-01-01', count: 7, unitsSold: 10, idPrefix: 'q1' })
  const secondBlock = weeklyRecords({ start: '2024-04-01', count: 7, unitsSold: 10, idPrefix: 'q2' })
  const baseline = computeSalesBaseline([...firstBlock, ...secondBlock])

  const spanDays = dayNumber('2024-05-19') - dayNumber('2024-01-01') + 1

  // 98 observed days inside a 140 day span: the six missing weeks are not zero,
  // they are unobserved, so the estimate is reported with a sparse warning.
  assert.equal(spanDays, 140)
  assert.equal(baseline.totals.observedDays, 98)
  assert.equal(baseline.coverage.spanDays, spanDays)
  assertClose(baseline.coverage.coverageRatio, 98 / spanDays)
  assert.ok(baseline.coverage.coverageRatio < MIN_COVERAGE_RATIO)
  assert.equal(baseline.confidence, 'low')
  assert.deepEqual(warningCodes(baseline), ['sparse_history'])
  assertClose(baseline.monthlyUnits, 140 / (98 / AVG_DAYS_PER_MONTH))
})

test('uses gross units sold and reports returns without deducting them', () => {
  const baseline = computeSalesBaseline([
    salesRecord({
      id: 'jan',
      start: '2024-01-01',
      end: '2024-01-31',
      unitsSold: 100,
      returnsUnits: 20,
    }),
  ])

  assert.equal(baseline.unitsBasis, 'gross')
  assert.equal(baseline.monthlyUnits, 100)
  assert.deepEqual(baseline.totals, {
    recordCount: 1,
    unitsSold: 100,
    returnsUnits: 20,
    observedDays: 31,
    observedMonths: 1,
  })
})

test('flags observed zero demand', () => {
  const baseline = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 0 }),
    salesRecord({ id: 'feb', start: '2024-02-01', end: '2024-02-29', unitsSold: 0 }),
    salesRecord({ id: 'mar', start: '2024-03-01', end: '2024-03-31', unitsSold: 0 }),
  ])

  assert.equal(baseline.monthlyUnits, 0)
  assert.equal(baseline.confidence, 'adequate')
  assert.deepEqual(warningCodes(baseline), ['zero_observed_demand'])
})

test('produces the same result regardless of record order', () => {
  const sorted = [
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 300 }),
    salesRecord({ id: 'feb', start: '2024-02-01', end: '2024-02-29', unitsSold: 280 }),
    salesRecord({ id: 'mar', start: '2024-03-01', end: '2024-03-31', unitsSold: 320 }),
    salesRecord({ id: 'apr', start: '2024-04-01', end: '2024-04-30', unitsSold: 310 }),
  ]

  assert.deepEqual(
    computeSalesBaseline([sorted[2], sorted[0], sorted[3], sorted[1]]),
    computeSalesBaseline(sorted),
  )
})

test('reports no sales history for a product without records', () => {
  const baseline = computeSalesBaseline([], { productId: PRODUCT_ID })

  assert.equal(baseline.productId, PRODUCT_ID)
  assert.equal(baseline.monthlyUnits, null)
  assert.equal(baseline.confidence, 'none')
  assert.deepEqual(baseline.warnings, [{ code: 'no_sales_history', recordIds: [] }])
  assert.deepEqual(baseline.coverage, {
    earliest: null,
    latest: null,
    spanDays: 0,
    spanMonths: 0,
    coverageRatio: 0,
    granularities: [],
  })
})

test('preserves full numerical precision', () => {
  const quarterly = computeSalesBaseline([
    salesRecord({ id: 'jan', start: '2024-01-01', end: '2024-01-31', unitsSold: 30 }),
    salesRecord({ id: 'feb', start: '2024-02-01', end: '2024-02-29', unitsSold: 30 }),
    salesRecord({ id: 'mar', start: '2024-03-01', end: '2024-03-31', unitsSold: 40 }),
  ])
  // 100 / 3 is not rounded to a display value anywhere in the module.
  assert.equal(quarterly.monthlyUnits, 100 / 3)

  const weekly = computeSalesBaseline(
    weeklyRecords({ start: '2024-01-01', count: 13, unitsSold: 7 }),
  )
  // 91 units over 91 days is exactly one average month of demand.
  assertClose(weekly.monthlyUnits, 91 / (91 / AVG_DAYS_PER_MONTH), 1e-12)
  assert.notEqual(weekly.monthlyUnits, Math.round(weekly.monthlyUnits))
})

test('rejects structurally invalid input', () => {
  assert.throws(() => computeSalesBaseline(null), TypeError)
  assert.throws(() => computeSalesBaseline([null]), TypeError)
  assert.throws(
    () => computeSalesBaseline([{ id: 'x', period: null, unitsSold: 1 }]),
    TypeError,
  )
  assert.throws(
    () =>
      computeSalesBaseline([
        salesRecord({ id: 'x', start: '01/01/2024', end: '2024-01-31', unitsSold: 1 }),
      ]),
    TypeError,
  )
  assert.throws(
    () =>
      computeSalesBaseline([
        salesRecord({ id: 'x', start: '2024-02-30', end: '2024-03-01', unitsSold: 1 }),
      ]),
    RangeError,
  )
  assert.throws(
    () =>
      computeSalesBaseline([
        salesRecord({ id: 'x', start: '2024-02-01', end: '2024-01-31', unitsSold: 1 }),
      ]),
    RangeError,
  )
  assert.throws(
    () =>
      computeSalesBaseline([
        salesRecord({ id: 'x', start: '2024-01-01', end: '2024-03-31', granularity: 'quarter', unitsSold: 1 }),
      ]),
    RangeError,
  )
  assert.throws(
    () =>
      computeSalesBaseline([
        salesRecord({ id: 'x', start: '2024-01-01', end: '2024-01-31', unitsSold: '10' }),
      ]),
    TypeError,
  )
  assert.throws(
    () =>
      computeSalesBaseline([
        salesRecord({ id: 'x', start: '2024-01-01', end: '2024-01-31', unitsSold: -1 }),
      ]),
    RangeError,
  )
  assert.throws(() => computeSalesBaseline([], { productId: '' }), TypeError)
})

test('refuses records of another product instead of mixing them into the baseline', () => {
  assert.throws(
    () =>
      computeSalesBaseline(
        [
          salesRecord({ id: 'a', start: '2024-01-01', end: '2024-01-31', unitsSold: 10 }),
          salesRecord({
            id: 'b',
            start: '2024-02-01',
            end: '2024-02-29',
            unitsSold: 10,
            productId: 'product-2',
          }),
        ],
        { productId: PRODUCT_ID },
      ),
    RangeError,
  )
})
