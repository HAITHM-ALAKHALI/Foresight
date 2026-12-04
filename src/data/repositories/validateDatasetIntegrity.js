import { DomainValidationError } from '../../domain/errors.js'
import { addError, createValidationResult } from '../../domain/validation.js'

function checkMoneyCurrency(money, expectedCurrency, field, errors) {
  if (!money || typeof money !== 'object') {
    return
  }

  if (money.currency !== expectedCurrency) {
    addError(
      errors,
      field,
      'currency_mismatch',
      `${field} must use the business base currency (${expectedCurrency}).`,
    )
  }
}

/**
 * Cross-record checks that cannot be expressed by validating one entity at a
 * time: references, business isolation, and currency consistency.
 */
export function validateDatasetIntegrity({ businesses, products, salesRecords }) {
  const errors = []
  const businessesById = new Map(businesses.map((business) => [business.id, business]))
  const productsById = new Map(products.map((product) => [product.id, product]))

  for (const [index, product] of products.entries()) {
    if (product.scope !== 'business') {
      continue
    }

    const business = businessesById.get(product.businessId)
    const field = `products[${index}]`

    if (!business) {
      addError(
        errors,
        `${field}.businessId`,
        'missing_reference',
        `${field} references a business that does not exist: ${product.businessId}.`,
      )
      continue
    }

    checkMoneyCurrency(
      product.price,
      business.baseCurrency,
      `${field}.price.currency`,
      errors,
    )
    checkMoneyCurrency(
      product.unitCost,
      business.baseCurrency,
      `${field}.unitCost.currency`,
      errors,
    )
    checkMoneyCurrency(
      product.suggestedPrice,
      business.baseCurrency,
      `${field}.suggestedPrice.currency`,
      errors,
    )
  }

  for (const [index, record] of salesRecords.entries()) {
    const field = `salesRecords[${index}]`
    const business = businessesById.get(record.businessId)
    const product = productsById.get(record.productId)

    if (!business) {
      addError(
        errors,
        `${field}.businessId`,
        'missing_reference',
        `${field} references a business that does not exist: ${record.businessId}.`,
      )
      continue
    }

    if (!product) {
      addError(
        errors,
        `${field}.productId`,
        'missing_reference',
        `${field} references a product that does not exist: ${record.productId}.`,
      )
      continue
    }

    if (product.scope !== 'business' || product.businessId !== record.businessId) {
      addError(
        errors,
        `${field}.productId`,
        'business_mismatch',
        `${field} references a product that belongs to another business.`,
      )
    }

    if (record.currency !== business.baseCurrency) {
      addError(
        errors,
        `${field}.currency`,
        'currency_mismatch',
        `${field}.currency must match the business base currency (${business.baseCurrency}).`,
      )
    }

    checkMoneyCurrency(
      record.recordedRevenue,
      record.currency,
      `${field}.recordedRevenue.currency`,
      errors,
    )
    checkMoneyCurrency(
      record.discounts,
      record.currency,
      `${field}.discounts.currency`,
      errors,
    )
  }

  return createValidationResult(errors)
}

export function assertDatasetIntegrity(dataset) {
  const result = validateDatasetIntegrity(dataset)

  if (!result.valid) {
    throw new DomainValidationError(
      'Seed data failed referential integrity checks.',
      result.errors,
    )
  }
}
