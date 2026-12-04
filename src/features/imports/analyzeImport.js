import {
  buildProductEntity,
  buildSalesRecordEntity,
} from '../management/entityFactory.js'
import { describeMapping, getMappedValue } from './columnMapping.js'
import { cellToText } from './parsing/table.js'

const DOMAIN_FIELD_MAP = Object.freeze({
  id: 'id',
  businessId: 'businessId',
  sku: 'sku',
  'name.en': 'nameEn',
  'name.ar': 'nameAr',
  'category.en': 'categoryEn',
  'category.ar': 'categoryAr',
  'price.amount': 'price',
  'unitCost.amount': 'unitCost',
  'suggestedPrice.amount': 'suggestedPrice',
  priceElasticity: 'priceElasticity',
  productId: 'productId',
  'period.start': 'periodStart',
  'period.end': 'periodEnd',
  'period.granularity': 'granularity',
  unitsSold: 'unitsSold',
  returnsUnits: 'returnsUnits',
  currency: 'currency',
})

const NUMBER_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/

export const PRODUCT_CONFLICT_POLICIES = Object.freeze(['skip', 'update'])

function textValue(value) {
  if (value === null || value === undefined) {
    return ''
  }

  if (value instanceof Date) {
    return cellToText(value)
  }

  return String(value).trim()
}

function parseNumber(value) {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : Number.NaN
  }

  const text = textValue(value)

  if (text === '') {
    return null
  }

  if (!NUMBER_PATTERN.test(text)) {
    return Number.NaN
  }

  return Number(text)
}

function isValidDateParts(year, month, day) {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false
  }

  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

/**
 * Accepts unambiguous date forms only: Excel date cells, ISO YYYY-MM-DD, and
 * YYYY/MM/DD. Ambiguous day/month orders are rejected instead of guessed.
 */
export function parseImportDate(value) {
  if (value instanceof Date) {
    const text = cellToText(value)
    return text === '' ? { value: null, error: 'invalid_date' } : { value: text }
  }

  const text = textValue(value)

  if (text === '') {
    return { value: null }
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  const slashMatch = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(text)
  const match = isoMatch ?? slashMatch

  if (!match) {
    return { value: null, error: 'invalid_date' }
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])

  if (!isValidDateParts(year, month, day)) {
    return { value: null, error: 'invalid_date' }
  }

  return {
    value: `${String(year).padStart(4, '0')}-${String(month).padStart(
      2,
      '0',
    )}-${String(day).padStart(2, '0')}`,
  }
}

function normalizeCurrency(value) {
  return textValue(value).toUpperCase()
}

function currencyErrors(value, businessCurrency, field = 'currency') {
  const currency = normalizeCurrency(value)

  if (currency === '') {
    return []
  }

  if (!/^[A-Z]{3}$/.test(currency)) {
    return [
      {
        field,
        code: 'invalid_format',
        message: 'Currency must be a three-letter ISO 4217 code.',
      },
    ]
  }

  if (currency !== businessCurrency) {
    return [
      {
        field,
        code: 'currency_mismatch',
        message: `Currency must match the business base currency (${businessCurrency}).`,
        params: { currency: businessCurrency },
      },
    ]
  }

  return []
}

function mapDomainError(error) {
  return {
    ...error,
    field: DOMAIN_FIELD_MAP[error.field] ?? error.field,
  }
}

function mergeErrors(...groups) {
  const errors = []
  const seen = new Set()

  for (const group of groups) {
    for (const error of group) {
      const key = `${error.field}|${error.code}|${error.message}`

      if (!seen.has(key)) {
        seen.add(key)
        errors.push(error)
      }
    }
  }

  return errors
}

function readValues(row, mapping, fieldKeys) {
  const values = {}

  for (const fieldKey of fieldKeys) {
    values[fieldKey] = getMappedValue(row, mapping, fieldKey)
  }

  return values
}

function missingMappingErrors(missingRequired) {
  return missingRequired.map((field) => ({
    field,
    code: 'required_mapping',
    message: 'Map a source column for this required field before importing.',
  }))
}

function duplicateRow(row, action, errors, values = {}) {
  return {
    rowNumber: row.rowNumber,
    status: 'duplicate',
    action,
    values,
    errors,
    warnings: [],
    entity: null,
  }
}

function invalidRow(row, errors, values = {}, warnings = []) {
  return {
    rowNumber: row.rowNumber,
    status: 'invalid',
    action: null,
    values,
    errors,
    warnings,
    entity: null,
  }
}

function validRow(row, action, entity, values, warnings = []) {
  return {
    rowNumber: row.rowNumber,
    status: 'valid',
    action,
    values,
    errors: [],
    warnings,
    entity,
  }
}

function indexProductsBySku(products) {
  const map = new Map()

  for (const product of products) {
    const key = textValue(product.sku).toLowerCase()

    if (key !== '') {
      map.set(key, product)
    }
  }

  return map
}

function resolveSkuReference({ sku, businessId, allProducts }) {
  const key = sku.toLowerCase()
  const inBusiness = allProducts.find(
    (product) =>
      product.businessId === businessId &&
      textValue(product.sku).toLowerCase() === key,
  )

  if (inBusiness) {
    return { product: inBusiness }
  }

  const elsewhere = allProducts.find(
    (product) => textValue(product.sku).toLowerCase() === key,
  )

  if (elsewhere) {
    return { error: 'cross_business_reference' }
  }

  return { error: 'missing_reference' }
}

function resolveIdReference({ productId, businessId, allProducts }) {
  const product = allProducts.find((candidate) => candidate.id === productId)

  if (!product) {
    return { error: 'missing_reference' }
  }

  if (product.businessId !== businessId) {
    return { error: 'cross_business_reference' }
  }

  return { product }
}

function analyzeProductRow({
  row,
  mappingInfo,
  business,
  productsBySku,
  seenSkuKeys,
  policy,
  existingIds,
  now,
}) {
  const values = readValues(row, mappingInfo.mapping, mappingInfo.fields.map((field) => field.key))

  if (!mappingInfo.isComplete) {
    return invalidRow(row, missingMappingErrors(mappingInfo.missingRequired), values)
  }

  const sku = textValue(values.sku)
  const nameEn = textValue(values.nameEn)
  const nameAr = textValue(values.nameAr)
  const categoryEn = textValue(values.categoryEn)
  const categoryAr = textValue(values.categoryAr)
  const price = parseNumber(values.price)
  const unitCost = parseNumber(values.unitCost)
  const suggestedPrice = parseNumber(values.suggestedPrice)
  const priceElasticity = parseNumber(values.priceElasticity)
  const errors = []

  if (sku === '') {
    errors.push({ field: 'sku', code: 'required', message: 'SKU is required.' })
  }

  if (nameEn === '') {
    errors.push({
      field: 'nameEn',
      code: 'required',
      message: 'Product name is required.',
    })
  }

  if (price === null) {
    errors.push({
      field: 'price',
      code: 'required',
      message: 'Price is required.',
    })
  } else if (Number.isNaN(price)) {
    errors.push({
      field: 'price',
      code: 'invalid_number',
      message: 'Price must be a number.',
    })
  }

  if (unitCost === null) {
    errors.push({
      field: 'unitCost',
      code: 'required',
      message: 'Unit cost is required.',
    })
  } else if (Number.isNaN(unitCost)) {
    errors.push({
      field: 'unitCost',
      code: 'invalid_number',
      message: 'Unit cost must be a number.',
    })
  }

  if (Number.isNaN(suggestedPrice)) {
    errors.push({
      field: 'suggestedPrice',
      code: 'invalid_number',
      message: 'Suggested price must be a number.',
    })
  }

  if (Number.isNaN(priceElasticity)) {
    errors.push({
      field: 'priceElasticity',
      code: 'invalid_number',
      message: 'Price elasticity must be a number.',
    })
  }

  errors.push(...currencyErrors(values.currency, business.baseCurrency))

  let existing = null

  if (sku !== '') {
    const key = sku.toLowerCase()

    if (seenSkuKeys.has(key)) {
      return duplicateRow(
        row,
        null,
        [
          {
            field: 'sku',
            code: 'duplicate_in_file',
            message: `SKU ${sku} appears more than once in this file.`,
            params: { sku },
          },
        ],
        values,
      )
    }

    seenSkuKeys.add(key)
    const match = productsBySku.get(key) ?? null

    if (match) {
      if (policy === 'update' && match.source?.kind === 'manual') {
        existing = match
      } else {
        return duplicateRow(
          row,
          null,
          [
            {
              field: 'sku',
              code: 'duplicate_product_sku',
              message: `A product with SKU ${sku} already exists in this business.`,
              params: { sku },
            },
          ],
          values,
        )
      }
    }
  }

  if (errors.length > 0) {
    return invalidRow(row, errors, values)
  }

  const result = buildProductEntity(
    {
      sku,
      nameEn,
      nameAr,
      categoryEn,
      categoryAr,
      price,
      unitCost,
      suggestedPrice: suggestedPrice === null ? '' : suggestedPrice,
      priceElasticity: priceElasticity === null ? '' : priceElasticity,
    },
    {
      business,
      existing,
      existingIds,
      now,
    },
  )

  const domainErrors = result.errors.map(mapDomainError)

  if (!result.valid) {
    return invalidRow(row, mergeErrors(errors, domainErrors), values)
  }

  existingIds.add(result.entity.id)

  return validRow(
    row,
    existing ? 'update' : 'create',
    result.entity,
    values,
    existing
      ? [
          {
            code: 'product_will_update',
            params: { sku },
          },
        ]
      : [],
  )
}

function analyzeSalesRow({
  row,
  mappingInfo,
  business,
  allProducts,
  seenSalesKeys,
  existingIds,
  now,
}) {
  const values = readValues(row, mappingInfo.mapping, mappingInfo.fields.map((field) => field.key))

  if (!mappingInfo.isComplete) {
    return invalidRow(row, missingMappingErrors(mappingInfo.missingRequired), values)
  }

  const productSku = textValue(values.productSku)
  const productId = textValue(values.productId)
  const errors = []
  let product = null

  if (productSku === '' && productId === '') {
    errors.push({
      field: 'productReference',
      code: 'required',
      message: 'A product SKU or product ID is required.',
    })
  } else {
    const skuResult =
      productSku === ''
        ? null
        : resolveSkuReference({
            sku: productSku,
            businessId: business.id,
            allProducts,
          })
    const idResult =
      productId === ''
        ? null
        : resolveIdReference({
            productId,
            businessId: business.id,
            allProducts,
          })

    if (skuResult?.product && idResult?.product) {
      if (skuResult.product.id !== idResult.product.id) {
        errors.push({
          field: 'productReference',
          code: 'ambiguous_product_reference',
          message: 'The SKU and product ID refer to different products.',
        })
      } else {
        product = skuResult.product
      }
    } else if (skuResult?.error) {
      errors.push({
        field: 'productSku',
        code: skuResult.error,
        message:
          skuResult.error === 'cross_business_reference'
            ? 'This product belongs to another business.'
            : 'No product in this business matches this SKU.',
        params: { sku: productSku },
      })
    } else if (idResult?.error) {
      errors.push({
        field: 'productId',
        code: idResult.error,
        message:
          idResult.error === 'cross_business_reference'
            ? 'This product belongs to another business.'
            : 'No product matches this product ID.',
      })
    } else {
      product = skuResult?.product ?? idResult?.product ?? null
    }
  }

  const start = parseImportDate(values.periodStart)
  const end = parseImportDate(values.periodEnd)
  const unitsSold = parseNumber(values.unitsSold)
  const returnsUnits = parseNumber(values.returnsUnits)
  const granularity = textValue(values.granularity).toLowerCase() || 'month'
  const warnings = []

  if (start.value === null && start.error === undefined) {
    errors.push({
      field: 'periodStart',
      code: 'required',
      message: 'Period start is required.',
    })
  } else if (start.error) {
    errors.push({
      field: 'periodStart',
      code: 'invalid_date',
      message: 'Period start must be a valid YYYY-MM-DD date.',
    })
  }

  if (end.value === null && end.error === undefined) {
    errors.push({
      field: 'periodEnd',
      code: 'required',
      message: 'Period end is required.',
    })
  } else if (end.error) {
    errors.push({
      field: 'periodEnd',
      code: 'invalid_date',
      message: 'Period end must be a valid YYYY-MM-DD date.',
    })
  }

  if (unitsSold === null) {
    errors.push({
      field: 'unitsSold',
      code: 'required',
      message: 'Units sold is required.',
    })
  } else if (Number.isNaN(unitsSold)) {
    errors.push({
      field: 'unitsSold',
      code: 'invalid_number',
      message: 'Units sold must be a number.',
    })
  }

  if (Number.isNaN(returnsUnits)) {
    errors.push({
      field: 'returnsUnits',
      code: 'invalid_number',
      message: 'Returned units must be a number.',
    })
  }

  if (textValue(values.granularity) === '') {
    warnings.push({ code: 'default_granularity', params: { granularity } })
  }

  errors.push(...currencyErrors(values.currency, business.baseCurrency))

  if (errors.length > 0 || !product) {
    if (!product && errors.length === 0) {
      errors.push({
        field: 'productReference',
        code: 'missing_reference',
        message: 'Select a product that belongs to this business.',
      })
    }

    return invalidRow(row, errors, values, warnings)
  }

  const duplicateKey = [
    product.id,
    start.value,
    end.value,
    unitsSold,
    returnsUnits ?? '',
  ].join('|')

  if (seenSalesKeys.has(duplicateKey)) {
    return duplicateRow(
      row,
      null,
      [
        {
          field: 'productReference',
          code: 'duplicate_sales_row',
          message: 'This sales row duplicates another row in the same file.',
        },
      ],
      values,
    )
  }

  seenSalesKeys.add(duplicateKey)

  const result = buildSalesRecordEntity(
    {
      productId: product.id,
      periodStart: start.value,
      periodEnd: end.value,
      granularity,
      unitsSold,
      returnsUnits: returnsUnits === null ? '' : returnsUnits,
    },
    {
      business,
      products: allProducts.filter(
        (candidate) => candidate.businessId === business.id,
      ),
      existingIds,
      now,
    },
  )

  const domainErrors = result.errors.map(mapDomainError)

  if (!result.valid) {
    return invalidRow(row, mergeErrors(errors, domainErrors), values, warnings)
  }

  existingIds.add(result.entity.id)

  return validRow(row, 'create', result.entity, values, warnings)
}

/**
 * Builds the complete preview/validation result for one file. Nothing is
 * persisted here: entities are candidates until the caller explicitly commits.
 */
export function analyzeImport({
  entityType,
  headers = [],
  rows = [],
  mapping,
  business,
  products = [],
  allProducts = products,
  productPolicy = 'skip',
  existingProductIds = [],
  existingSalesRecordIds = [],
  sourceWarnings = [],
  now = new Date().toISOString(),
} = {}) {
  if (!business) {
    throw new TypeError('An active business is required to analyze an import.')
  }

  const policy = PRODUCT_CONFLICT_POLICIES.includes(productPolicy)
    ? productPolicy
    : 'skip'
  const mappingInfo = describeMapping(headers, entityType, mapping)
  const existingIds =
    entityType === 'product'
      ? new Set(existingProductIds)
      : new Set(existingSalesRecordIds)
  const productsBySku = indexProductsBySku(products)
  const seenSkuKeys = new Set()
  const seenSalesKeys = new Set()
  const records = []

  for (const row of rows) {
    if (entityType === 'product') {
      records.push(
        analyzeProductRow({
          row,
          mappingInfo,
          business,
          productsBySku,
          seenSkuKeys,
          policy,
          existingIds,
          now,
        }),
      )
    } else if (entityType === 'sales') {
      records.push(
        analyzeSalesRow({
          row,
          mappingInfo,
          business,
          allProducts,
          seenSalesKeys,
          existingIds,
          now,
        }),
      )
    } else {
      throw new RangeError(`Unsupported import entity type: ${entityType}`)
    }
  }

  const validRecords = records.filter((record) => record.status === 'valid')
  const invalidCount = records.filter(
    (record) => record.status === 'invalid',
  ).length
  const duplicateCount = records.filter(
    (record) => record.status === 'duplicate',
  ).length
  const createCount = validRecords.filter(
    (record) => record.action === 'create',
  ).length
  const updateCount = validRecords.filter(
    (record) => record.action === 'update',
  ).length
  const warnings = sourceWarnings.slice()

  if (mappingInfo.missingRequired.length > 0) {
    warnings.push({ code: 'missing_required_mapping' })
  }

  if (mappingInfo.unmappedColumnIndexes.length > 0) {
    warnings.push({
      code: 'unmapped_columns',
      params: { count: mappingInfo.unmappedColumnIndexes.length },
    })
  }

  return {
    entityType,
    totalRows: records.length,
    validCount: validRecords.length,
    invalidCount,
    duplicateCount,
    createCount,
    updateCount,
    skippedCount: invalidCount + duplicateCount,
    canCommit: mappingInfo.isComplete && validRecords.length > 0,
    mappingInfo,
    records,
    warnings,
    productPolicy: policy,
  }
}

export function buildCommitBatch(analysis) {
  const products = []
  const salesRecords = []

  for (const record of analysis.records) {
    if (record.status !== 'valid' || !record.entity) {
      continue
    }

    if (record.entity.productId !== undefined) {
      salesRecords.push(record.entity)
    } else {
      products.push(record.entity)
    }
  }

  return { products, salesRecords }
}
