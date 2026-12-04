import {
  seedBusinesses,
  seedProducts,
  seedSalesRecords,
} from '../seed/index.js'
import { createDataRepository } from './createDataRepository.js'

// The only application-level data source for business, product, and sales
// records. React components read this through the workspace context.
export const dataRepository = createDataRepository({
  businesses: seedBusinesses,
  products: seedProducts,
  salesRecords: seedSalesRecords,
})
