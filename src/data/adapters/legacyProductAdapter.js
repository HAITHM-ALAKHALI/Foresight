import { DOMAIN_SCHEMA_VERSION } from '../../domain/constants.js'
import { assertProduct } from '../../domain/entities/product.js'
import { isPlainObject } from '../../domain/validation.js'
import {
  LEGACY_DATA_TIMESTAMP,
  assertLegacyRecord,
  legacyLocalizedText,
} from './legacySupport.js'

function buildLegacyProduct(legacyProduct, { businessId, scope, currency }) {
  assertLegacyRecord(legacyProduct, 'Legacy product')

  const product = {
    id: legacyProduct.id,
    businessId,
    scope,
    sku: legacyProduct.sku,
    name: legacyLocalizedText(
      `products.${legacyProduct.id}.name`,
      legacyProduct.name,
    ),
    category:
      typeof legacyProduct.category === 'string'
        ? legacyLocalizedText(
            `products.${legacyProduct.id}.category`,
            legacyProduct.category,
          )
        : undefined,
    status: legacyProduct.status === 'archived' ? 'archived' : 'active',
    price: {
      amount: legacyProduct.price,
      currency,
    },
    unitCost: {
      amount: legacyProduct.unitCost,
      currency,
    },
    suggestedPrice:
      typeof legacyProduct.suggestedPrice === 'number'
        ? {
            amount: legacyProduct.suggestedPrice,
            currency,
          }
        : undefined,
    priceElasticity:
      typeof legacyProduct.priceElasticity === 'number'
        ? legacyProduct.priceElasticity
        : undefined,
    visual:
      typeof legacyProduct.tone === 'string' ||
      typeof legacyProduct.monogram === 'string'
        ? {
            tone:
              typeof legacyProduct.tone === 'string'
                ? legacyProduct.tone
                : undefined,
            monogram:
              typeof legacyProduct.monogram === 'string'
                ? legacyProduct.monogram
                : undefined,
          }
        : undefined,
    source: { kind: 'seed' },
    createdAt: LEGACY_DATA_TIMESTAMP,
    updatedAt: LEGACY_DATA_TIMESTAMP,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  }

  assertProduct(product)
  return product
}

export function adaptLegacyCatalogProduct(legacyProduct, business) {
  assertLegacyRecord(business, 'Legacy business')

  if (
    legacyProduct.currency !== undefined &&
    legacyProduct.currency !== business.baseCurrency
  ) {
    throw new RangeError(
      'Legacy catalog product currency must match the business base currency. Use adaptLegacyBenchmark for benchmark data.',
    )
  }

  return buildLegacyProduct(legacyProduct, {
    businessId: business.id,
    scope: 'business',
    currency: business.baseCurrency,
  })
}

export function adaptLegacyProducts(products, business) {
  if (!Array.isArray(products)) {
    throw new TypeError('Legacy products must be an array.')
  }

  return products.map((product) => adaptLegacyCatalogProduct(product, business))
}

export function adaptLegacyBenchmark(legacyBenchmark) {
  assertLegacyRecord(legacyBenchmark, 'Legacy benchmark')

  return buildLegacyProduct(legacyBenchmark, {
    businessId: null,
    scope: 'benchmark',
    currency: legacyBenchmark.currency ?? 'YER',
  })
}

export function isBenchmarkProduct(product) {
  return isPlainObject(product) && product.scope === 'benchmark'
}
