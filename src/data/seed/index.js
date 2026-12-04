import {
  LEGACY_REFERENCE_PERIOD,
  adaptLegacyBusiness,
  adaptLegacyProducts,
  adaptLegacySalesRecords,
} from '../adapters/index.js'
import { products as legacyProducts } from '../products.js'
import { store } from '../store.js'
import {
  SYNTHETIC_DEMO_DATASET,
  syntheticDemoBusinesses,
  syntheticDemoProducts,
  syntheticDemoSalesRecords,
} from './syntheticDemoSeed.js'

export { SYNTHETIC_DEMO_DATASET }

export const SYNTHETIC_DEMO_NOTICE =
  'All businesses, products, and sales records in this preview are synthetic demo fixtures, not real customer data or verified sales history.'

// The existing Northstar Supply records are adapted from the untouched legacy
// seed so their product values and monthly units remain exactly the same.
export const northstarBusiness = Object.freeze({
  ...adaptLegacyBusiness(store),
  isSyntheticDemo: true,
})

const northstarProducts = Object.freeze(
  adaptLegacyProducts(legacyProducts, northstarBusiness),
)

const northstarSalesRecords = Object.freeze(
  adaptLegacySalesRecords(legacyProducts, northstarBusiness, {
    period: LEGACY_REFERENCE_PERIOD,
  }),
)

export const seedBusinesses = Object.freeze([
  northstarBusiness,
  ...syntheticDemoBusinesses,
])

export const seedProducts = Object.freeze([
  ...northstarProducts,
  ...syntheticDemoProducts,
])

export const seedSalesRecords = Object.freeze([
  ...northstarSalesRecords,
  ...syntheticDemoSalesRecords,
])

export const demoBusinessIds = Object.freeze(
  seedBusinesses.map((business) => business.id),
)

export const seedBusinessIds = Object.freeze(
  seedBusinesses.map((business) => business.id),
)
export const seedProductIds = Object.freeze(
  seedProducts.map((product) => product.id),
)
export const seedSalesRecordIds = Object.freeze(
  seedSalesRecords.map((record) => record.id),
)

const seedBusinessIdSet = new Set(seedBusinessIds)
const seedProductIdSet = new Set(seedProductIds)
const seedSalesRecordIdSet = new Set(seedSalesRecordIds)

export function isSeedBusinessId(id) {
  return seedBusinessIdSet.has(id)
}

export function isSeedProductId(id) {
  return seedProductIdSet.has(id)
}

export function isSeedSalesRecordId(id) {
  return seedSalesRecordIdSet.has(id)
}
