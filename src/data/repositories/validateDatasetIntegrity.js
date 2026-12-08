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
export function validateDatasetIntegrity({
  businesses,
  products,
  salesRecords,
  scenarios = [],
}) {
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

  for (const [index, scenario] of scenarios.entries()) {
    const field = `scenarios[${index}]`
    const business = businessesById.get(scenario.businessId)

    if (!business) {
      addError(
        errors,
        `${field}.businessId`,
        'missing_reference',
        `${field} references a business that does not exist: ${scenario.businessId}.`,
      )
      continue
    }

    if (business.isSyntheticDemo === true) {
      addError(
        errors,
        `${field}.businessId`,
        'invalid_ownership',
        `${field} cannot be attached to a synthetic demo business.`,
      )
    }

    if (scenario.currency !== business.baseCurrency) {
      addError(
        errors,
        `${field}.currency`,
        'currency_mismatch',
        `${field}.currency must match the business base currency (${business.baseCurrency}).`,
      )
    }

    if (scenario.productSnapshot.id !== scenario.productId) {
      addError(
        errors,
        `${field}.productSnapshot.id`,
        'business_mismatch',
        `${field}.productSnapshot.id must match productId.`,
      )
    }

    if (scenario.inputs.productId !== scenario.productId) {
      addError(
        errors,
        `${field}.inputs.productId`,
        'business_mismatch',
        `${field}.inputs.productId must match productId.`,
      )
    }

    if (scenario.baseline.monthlyUnits !== scenario.inputs.currentQuantity) {
      addError(
        errors,
        `${field}.baseline.monthlyUnits`,
        'invalid_value',
        `${field}.baseline.monthlyUnits must match inputs.currentQuantity.`,
      )
    }

    const product = productsById.get(scenario.productId)

    // A deleted product must not invalidate historical scenarios. If the
    // product still exists, it must belong to the same business.
    if (product) {
      if (product.scope !== 'business' || product.businessId !== scenario.businessId) {
        addError(
          errors,
          `${field}.productId`,
          'business_mismatch',
          `${field} references a product that belongs to another business.`,
        )
      }
    }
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
