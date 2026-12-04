import { assertBusiness } from '../../domain/entities/business.js'
import { createEntityRepository } from './createEntityRepository.js'

function summarizePeriod(salesRecords) {
  if (salesRecords.length === 0) {
    return Object.freeze({ start: null, end: null })
  }

  let start = salesRecords[0].period.start
  let end = salesRecords[0].period.end

  for (const record of salesRecords) {
    if (record.period.start < start) {
      start = record.period.start
    }
    if (record.period.end > end) {
      end = record.period.end
    }
  }

  return Object.freeze({ start, end })
}

/**
 * Business lookup plus a minimal, business-scoped summary. The summary only
 * reads records already owned by the requested business, so data from different
 * workspaces is never mixed.
 */
export function createBusinessRepository({
  records,
  productRepository,
  salesRepository,
}) {
  const base = createEntityRepository({
    label: 'Business',
    records,
    assertRecord: assertBusiness,
  })
  const summaryCache = new Map()

  function getSummary(businessId) {
    const business = base.getById(businessId)

    if (!business) {
      return null
    }

    if (summaryCache.has(businessId)) {
      return summaryCache.get(businessId)
    }

    const businessProducts = productRepository.getByBusinessId(businessId)
    const businessSales = salesRepository.getByBusinessId(businessId)
    const totalUnitsSold = businessSales.reduce(
      (total, record) => total + record.unitsSold,
      0,
    )
    const summary = Object.freeze({
      businessId: business.id,
      currency: business.baseCurrency,
      productCount: businessProducts.length,
      salesRecordCount: businessSales.length,
      totalUnitsSold,
      period: summarizePeriod(businessSales),
    })

    summaryCache.set(businessId, summary)
    return summary
  }

  return Object.freeze({
    getAll: base.getAll,
    getById: base.getById,
    getSummary,
  })
}
