import { isPlainObject } from '../../../domain/validation.js'
import { computeSalesBaseline } from './salesBaseline.js'

// Prepares business-scoped products for the pricing simulator without changing
// it. A workbench product keeps the flat shape PricingSimulator already reads
// (price, unitCost, monthlySales, ...) and carries the sales baseline it was
// derived from. monthlySales is null when the records cannot support an
// automatic baseline, so a workbench product is only simulator-ready once
// resolveSimulationProduct confirms a usable quantity.

/**
 * @typedef {Object} WorkbenchProduct
 * @property {string} id
 * @property {string} sku
 * @property {string} name                 English name (localize for display)
 * @property {string|null} nameAr
 * @property {string} category
 * @property {string|null} categoryAr
 * @property {'active'|'archived'} status
 * @property {number} price
 * @property {number} unitCost
 * @property {number} [suggestedPrice]
 * @property {number} [priceElasticity]
 * @property {'supplied'|'assumed'} elasticitySource
 * @property {string} currency
 * @property {string} [tone]
 * @property {string} [monogram]
 * @property {ReturnType<computeSalesBaseline>} baseline
 * @property {number|null} monthlySales     estimated monthly demand, or null
 * @property {boolean} requiresManualBaseline
 */

export const ELASTICITY_SOURCES = Object.freeze(['supplied', 'assumed'])
export const BASELINE_INPUT_SOURCES = Object.freeze(['computed', 'user'])

function assertArray(value, label) {
  if (!Array.isArray(value)) {
    throw new TypeError(`${label} must be provided as an array.`)
  }
}

function assertFiniteNumber(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label} must be a finite number.`)
  }
}

function assertMoneyAmount(money, label) {
  if (!isPlainObject(money)) {
    throw new TypeError(`${label} must be a money object.`)
  }

  assertFiniteNumber(money.amount, `${label}.amount`)
}

function englishText(value) {
  return value?.en ?? ''
}

function toWorkbenchProduct(product, salesRecords) {
  const baseline = computeSalesBaseline(salesRecords, { productId: product.id })
  const hasElasticity = typeof product.priceElasticity === 'number'

  return {
    id: product.id,
    sku: product.sku,
    name: englishText(product.name),
    nameAr: product.name?.ar ?? null,
    category: englishText(product.category),
    categoryAr: product.category?.ar ?? null,
    status: product.status,
    price: product.price.amount,
    unitCost: product.unitCost.amount,
    suggestedPrice: product.suggestedPrice?.amount,
    priceElasticity: hasElasticity ? product.priceElasticity : undefined,
    currency: product.price.currency,
    tone: product.visual?.tone,
    monogram: product.visual?.monogram,
    elasticitySource: hasElasticity ? 'supplied' : 'assumed',
    baseline,
    monthlySales: baseline.monthlyUnits,
    requiresManualBaseline:
      baseline.monthlyUnits === null || baseline.monthlyUnits === 0,
  }
}

/**
 * Maps the active business's domain products and sales records to simulator
 * view models with a sales baseline per product.
 *
 * Only records of the active business are accepted. Any product or record from
 * another business, or a benchmark product, throws instead of being merged, so
 * data cannot leak across workspaces. Sales of other products in the same
 * business are ignored rather than mixed into a product's baseline.
 *
 * @param {Object<string, unknown>[]} products domain products of one business
 * @param {Object<string, unknown>[]} salesRecords domain sales records
 * @param {{businessId: string}} options
 */
export function buildSimulationWorkbench(
  products,
  salesRecords,
  { businessId } = {},
) {
  assertArray(products, 'Products')
  assertArray(salesRecords, 'Sales records')

  if (typeof businessId !== 'string' || businessId.trim() === '') {
    throw new TypeError('A business ID is required to build a simulation workbench.')
  }

  const recordsByProductId = new Map()

  for (const [index, record] of salesRecords.entries()) {
    if (!isPlainObject(record)) {
      throw new TypeError(`Sales record at index ${index} must be an object.`)
    }

    if (record.businessId !== businessId) {
      throw new RangeError(
        `Sales record ${record.id} does not belong to business ${businessId}.`,
      )
    }

    if (!recordsByProductId.has(record.productId)) {
      recordsByProductId.set(record.productId, [])
    }

    recordsByProductId.get(record.productId).push(record)
  }

  const workbenchProducts = products.map((product, index) => {
    if (!isPlainObject(product)) {
      throw new TypeError(`Product at index ${index} must be an object.`)
    }

    if (product.scope !== 'business' || product.businessId !== businessId) {
      throw new RangeError(
        `Product ${product.id} does not belong to business ${businessId}.`,
      )
    }

    assertMoneyAmount(product.price, `Product ${product.id} price`)
    assertMoneyAmount(product.unitCost, `Product ${product.id} unitCost`)

    return toWorkbenchProduct(
      product,
      recordsByProductId.get(product.id) ?? [],
    )
  })

  return { businessId, products: workbenchProducts }
}

/**
 * Resolves display names from each product's own localized text. Demo products
 * keep working through their dictionary keys; user-created products fall back
 * to these fields, which is the only place their Arabic names exist.
 */
export function localizeWorkbenchProducts(products, language = 'en') {
  assertArray(products, 'Products')

  const useArabic = language === 'ar'

  return products.map((product, index) => {
    if (!isPlainObject(product)) {
      throw new TypeError(`Product at index ${index} must be an object.`)
    }

    return {
      ...product,
      name: useArabic && product.nameAr ? product.nameAr : product.name,
      category:
        useArabic && product.categoryAr ? product.categoryAr : product.category,
    }
  })
}

/** The product the simulator starts on, matching the dashboard's first row. */
export function selectDefaultSimulationProduct(products) {
  return Array.isArray(products) && products.length > 0 ? products[0] : null
}

/** Suggested price when the catalog has one, otherwise the current price. */
export function getDefaultSimulationProposedPrice(product) {
  return String(product.suggestedPrice ?? product.price)
}

function parseManualBaseline(value) {
  const notProvided =
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '')

  if (notProvided) {
    return { provided: false, value: null }
  }

  const parsed =
    typeof value === 'number' ? value : Number(String(value).trim())

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { provided: true, value: null }
  }

  return { provided: true, value: parsed }
}

function withBaselineInput(product, quantity, source) {
  return {
    ok: true,
    reason: null,
    product: {
      ...product,
      monthlySales: quantity,
      baselineInput: { quantity, source },
    },
  }
}

/**
 * Returns a simulator-ready product with a numeric monthlySales.
 *
 * An explicit manual baseline always wins and is recorded as user-provided.
 * Otherwise the computed baseline is used when it is a positive number. A null
 * (unreliable) or zero baseline needs a manual value: the result reports
 * `manual_baseline_required` instead of handing the simulator an invalid
 * quantity.
 *
 * @param {WorkbenchProduct} product
 * @param {{manualMonthlyUnits?: number|string}} [options]
 */
export function resolveSimulationProduct(product, { manualMonthlyUnits } = {}) {
  if (!isPlainObject(product) || !isPlainObject(product.baseline)) {
    throw new TypeError('A workbench product with a sales baseline is required.')
  }

  const manual = parseManualBaseline(manualMonthlyUnits)

  if (manual.provided) {
    return manual.value === null
      ? { ok: false, reason: 'manual_baseline_invalid', product: null }
      : withBaselineInput(product, manual.value, 'user')
  }

  const computed = product.baseline.monthlyUnits

  if (typeof computed === 'number' && computed > 0) {
    return withBaselineInput(product, computed, 'computed')
  }

  return { ok: false, reason: 'manual_baseline_required', product: null }
}
