import { DOMAIN_SCHEMA_VERSION } from '../../domain/constants.js'
import { assertSalesRecord } from '../../domain/entities/salesRecord.js'
import {
  LEGACY_DATA_TIMESTAMP,
  assertLegacyRecord,
  copyPeriod,
} from './legacySupport.js'

export function adaptLegacySalesRecord(legacyProduct, business, options = {}) {
  assertLegacyRecord(legacyProduct, 'Legacy product')
  assertLegacyRecord(business, 'Legacy business')

  if (
    legacyProduct.currency !== undefined &&
    legacyProduct.currency !== business.baseCurrency
  ) {
    throw new RangeError(
      'Legacy sales currency must match the business base currency. Benchmark data stays separate.',
    )
  }

  const period = copyPeriod(options.period)
  const currency = business.baseCurrency

  const salesRecord = {
    id:
      options.id ??
      `sales-${business.id}-${legacyProduct.id}-${period.start}`,
    businessId: business.id,
    productId: legacyProduct.id,
    period,
    unitsSold: legacyProduct.monthlySales,
    currency,
    source: { kind: 'seed' },
    createdAt: LEGACY_DATA_TIMESTAMP,
    updatedAt: LEGACY_DATA_TIMESTAMP,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  }

  assertSalesRecord(salesRecord)
  return salesRecord
}

export function adaptLegacySalesRecords(products, business, options = {}) {
  if (!Array.isArray(products)) {
    throw new TypeError('Legacy products must be an array.')
  }

  return products.map((product) =>
    adaptLegacySalesRecord(product, business, options),
  )
}
