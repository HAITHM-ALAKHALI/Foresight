import { DOMAIN_SCHEMA_VERSION } from '../../domain/constants.js'
import { validateBusiness } from '../../domain/entities/business.js'
import { validateProduct } from '../../domain/entities/product.js'
import { validateSalesRecord } from '../../domain/entities/salesRecord.js'
import { isSupportedPriceElasticity } from '../../domain/validation.js'

export const EMPTY_BUSINESS_FORM = Object.freeze({
  nameEn: '',
  nameAr: '',
  baseCurrency: 'USD',
  location: '',
  ownerName: '',
})

export const EMPTY_PRODUCT_FORM = Object.freeze({
  sku: '',
  nameEn: '',
  nameAr: '',
  categoryEn: '',
  categoryAr: '',
  price: '',
  unitCost: '',
  suggestedPrice: '',
  priceElasticity: '',
})

export const EMPTY_SALES_FORM = Object.freeze({
  productId: '',
  periodStart: '',
  periodEnd: '',
  granularity: 'month',
  unitsSold: '',
  returnsUnits: '',
})

function trim(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function localizedText(english, arabic) {
  const text = { en: english }

  if (arabic) {
    text.ar = arabic
  }

  return text
}

function parseRequiredNumber(value) {
  if (typeof value === 'number') {
    return value
  }

  if (typeof value !== 'string' || value.trim() === '') {
    return Number.NaN
  }

  return Number(value)
}

function parseOptionalNumber(value) {
  if (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    return undefined
  }

  return parseRequiredNumber(value)
}

export function slugify(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
}

export function createUniqueId({ prefix = '', source = '', existingIds }) {
  const base = slugify(source) || 'record'
  const prefixPart = prefix ? `${prefix}-` : ''
  const root = `${prefixPart}${base}`

  if (!existingIds || !existingIds.has(root)) {
    return root
  }

  let suffix = 2

  while (existingIds.has(`${root}-${suffix}`)) {
    suffix += 1
  }

  return `${root}-${suffix}`
}

export function resolveUserTimezone(fallback = 'UTC') {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || fallback
  } catch {
    return fallback
  }
}

export function createBusinessFormValues(business) {
  if (!business) {
    return { ...EMPTY_BUSINESS_FORM }
  }

  return {
    nameEn: business.name?.en ?? '',
    nameAr: business.name?.ar ?? '',
    baseCurrency: business.baseCurrency ?? 'USD',
    location: business.profile?.location?.label ?? '',
    ownerName: business.profile?.ownerName ?? '',
  }
}

export function buildBusinessEntity(
  values,
  {
    existing = null,
    existingIds = new Set(),
    now = new Date().toISOString(),
    timezone = resolveUserTimezone(),
    defaultLocale = 'en',
  } = {},
) {
  const nameEn = trim(values.nameEn)
  const nameAr = trim(values.nameAr)
  const baseCurrency = trim(values.baseCurrency).toUpperCase()
  const location = trim(values.location)
  const ownerName = trim(values.ownerName)
  const id =
    existing?.id ??
    createUniqueId({ source: nameEn, existingIds })

  const profile = {
    ...(existing?.profile ?? {}),
    location: location ? { label: location } : {},
  }

  if (ownerName) {
    profile.ownerName = ownerName
  } else {
    delete profile.ownerName
  }

  const entity = {
    id,
    slug: existing?.slug ?? id,
    name: localizedText(nameEn, nameAr),
    type: existing?.type ?? 'retail',
    status: existing?.status ?? 'active',
    baseCurrency,
    defaultLocale: existing?.defaultLocale ?? defaultLocale,
    timezone: existing?.timezone ?? timezone,
    profile,
    settings: existing?.settings ?? {
      fiscalYearStartMonth: 1,
      defaultSalesGranularity: 'month',
    },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
    isSyntheticDemo: false,
  }

  const result = validateBusiness(entity)

  return {
    entity,
    errors: result.errors,
    valid: result.valid,
  }
}

export function createProductFormValues(product) {
  if (!product) {
    return { ...EMPTY_PRODUCT_FORM }
  }

  return {
    sku: product.sku ?? '',
    nameEn: product.name?.en ?? '',
    nameAr: product.name?.ar ?? '',
    categoryEn: product.category?.en ?? '',
    categoryAr: product.category?.ar ?? '',
    price: String(product.price?.amount ?? ''),
    unitCost: String(product.unitCost?.amount ?? ''),
    suggestedPrice:
      product.suggestedPrice === undefined
        ? ''
        : String(product.suggestedPrice.amount),
    priceElasticity:
      product.priceElasticity === undefined
        ? ''
        : String(product.priceElasticity),
  }
}

export function buildProductEntity(
  values,
  {
    business,
    existing = null,
    existingIds = new Set(),
    now = new Date().toISOString(),
  } = {},
) {
  if (!business) {
    return {
      entity: null,
      errors: [
        {
          field: 'businessId',
          code: 'missing_reference',
          message: 'A product must belong to an existing business.',
        },
      ],
      valid: false,
    }
  }

  const sku = trim(values.sku)
  const nameEn = trim(values.nameEn)
  const nameAr = trim(values.nameAr)
  const categoryEn = trim(values.categoryEn)
  const categoryAr = trim(values.categoryAr)
  const priceAmount = parseRequiredNumber(values.price)
  const unitCostAmount = parseRequiredNumber(values.unitCost)
  const suggestedPriceAmount = parseOptionalNumber(values.suggestedPrice)
  const priceElasticity = parseOptionalNumber(values.priceElasticity)
  const id =
    existing?.id ??
    createUniqueId({
      prefix: 'product',
      source: sku || nameEn,
      existingIds,
    })

  const entity = {
    id,
    businessId: business.id,
    scope: 'business',
    sku,
    name: localizedText(nameEn, nameAr),
    category:
      categoryEn || categoryAr
        ? localizedText(categoryEn, categoryAr)
        : undefined,
    description: existing?.description,
    status: existing?.status ?? 'active',
    price: { amount: priceAmount, currency: business.baseCurrency },
    unitCost: { amount: unitCostAmount, currency: business.baseCurrency },
    suggestedPrice:
      suggestedPriceAmount === undefined
        ? undefined
        : { amount: suggestedPriceAmount, currency: business.baseCurrency },
    priceElasticity,
    visual: existing?.visual,
    source: { kind: 'manual' },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  }

  const result = validateProduct(entity)
  const errors = [...result.errors]

  // Stored entities keep the historical "finite number" rule so existing
  // workspaces still load. New form/import input must supply ordinary-demand
  // elasticity: a finite negative number (or omit it for the default).
  if (
    priceElasticity !== undefined &&
    !isSupportedPriceElasticity(priceElasticity) &&
    !errors.some((error) => error.field === 'priceElasticity')
  ) {
    errors.push({
      field: 'priceElasticity',
      code: 'invalid_elasticity',
      message: 'Price elasticity must be a finite negative number.',
    })
  }

  return {
    entity,
    errors,
    valid: errors.length === 0,
  }
}

export function createSalesRecordFormValues(record) {
  if (!record) {
    return { ...EMPTY_SALES_FORM }
  }

  return {
    productId: record.productId ?? '',
    periodStart: record.period?.start ?? '',
    periodEnd: record.period?.end ?? '',
    granularity: record.period?.granularity ?? 'month',
    unitsSold: String(record.unitsSold ?? ''),
    returnsUnits:
      record.returnsUnits === undefined ? '' : String(record.returnsUnits),
  }
}

export function buildSalesRecordEntity(
  values,
  {
    business,
    products = [],
    existing = null,
    existingIds = new Set(),
    now = new Date().toISOString(),
  } = {},
) {
  if (!business) {
    return {
      entity: null,
      errors: [
        {
          field: 'businessId',
          code: 'missing_reference',
          message: 'A sales record must belong to an existing business.',
        },
      ],
      valid: false,
    }
  }

  const productId = trim(values.productId)
  const periodStart = trim(values.periodStart)
  const periodEnd = trim(values.periodEnd)
  const granularity = trim(values.granularity) || 'month'
  const unitsSold = parseRequiredNumber(values.unitsSold)
  const returnsUnits = parseOptionalNumber(values.returnsUnits)
  const product = products.find((candidate) => candidate.id === productId)
  const id =
    existing?.id ??
    createUniqueId({
      prefix: 'sale',
      source: `${productId}-${periodStart}`,
      existingIds,
    })

  const entity = {
    id,
    businessId: business.id,
    productId,
    period: {
      start: periodStart,
      end: periodEnd,
      granularity,
    },
    unitsSold,
    returnsUnits,
    recordedRevenue: existing?.recordedRevenue,
    discounts: existing?.discounts,
    currency: business.baseCurrency,
    source: { kind: 'manual' },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  }

  const result = validateSalesRecord(entity)
  const errors = result.errors.slice()

  if (productId && !product) {
    errors.push({
      field: 'productId',
      code: 'missing_reference',
      message: 'Select a product that belongs to this business.',
    })
  } else if (product && product.businessId !== business.id) {
    errors.push({
      field: 'productId',
      code: 'business_mismatch',
      message: 'The selected product belongs to another business.',
    })
  }

  return {
    entity,
    errors,
    valid: errors.length === 0,
  }
}
