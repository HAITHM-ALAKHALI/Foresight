import { assertProduct } from '../../domain/entities/product.js'
import { assertSalesRecord } from '../../domain/entities/salesRecord.js'
import { createBusinessRepository } from './createBusinessRepository.js'
import { createEntityRepository } from './createEntityRepository.js'
import { assertDatasetIntegrity } from './validateDatasetIntegrity.js'

/**
 * Assembles the backend-independent data access layer used by the app. A future
 * backend can replace this factory with another implementation of the same
 * getAll/getById/getByBusinessId/getSummary operations.
 */
export function createDataRepository({ businesses, products, salesRecords }) {
  const productRepository = createEntityRepository({
    label: 'Product',
    records: products,
    assertRecord: assertProduct,
    getBusinessId: (product) =>
      product.scope === 'business' ? product.businessId : null,
  })

  const salesRepository = createEntityRepository({
    label: 'Sales record',
    records: salesRecords,
    assertRecord: assertSalesRecord,
    getBusinessId: (record) => record.businessId,
  })

  const businessRepository = createBusinessRepository({
    records: businesses,
    productRepository,
    salesRepository,
  })

  assertDatasetIntegrity({
    businesses: businessRepository.getAll(),
    products: productRepository.getAll(),
    salesRecords: salesRepository.getAll(),
  })

  return Object.freeze({
    businesses: businessRepository,
    products: productRepository,
    salesRecords: salesRepository,
  })
}
