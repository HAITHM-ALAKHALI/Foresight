import { DOMAIN_SCHEMA_VERSION } from '../../domain/constants.js'
import { assertBusiness } from '../../domain/entities/business.js'
import { assertProduct } from '../../domain/entities/product.js'
import { assertSalesRecord } from '../../domain/entities/salesRecord.js'

// Every record in this module is a hand-written, explicitly synthetic demo
// fixture. It is not customer data and it is not verified sales history.
export const SYNTHETIC_DEMO_DATASET = 'synthetic-demo'

const TIMESTAMP = '2024-01-01T00:00:00.000Z'

const REFERENCE_PERIOD = Object.freeze({
  start: '2024-01-01',
  end: '2024-01-31',
  granularity: 'month',
})

function localizedText(en, ar) {
  return { en, ar }
}

function createBusinessRecord({
  id,
  name,
  nameAr,
  baseCurrency,
  timezone,
  location,
  ownerName,
  legalName,
  description,
  descriptionAr,
}) {
  const business = {
    id,
    slug: id,
    name: localizedText(name, nameAr),
    type: 'retail',
    status: 'active',
    baseCurrency,
    defaultLocale: 'en',
    timezone,
    profile: {
      legalName,
      description: localizedText(description, descriptionAr),
      location: { label: location },
      ownerName,
    },
    settings: {
      fiscalYearStartMonth: 1,
      defaultSalesGranularity: 'month',
    },
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
    isSyntheticDemo: true,
  }

  assertBusiness(business)
  return business
}

const cedarAndClay = createBusinessRecord({
  id: 'cedar-clay-studio',
  name: 'Cedar & Clay Studio',
  nameAr: 'استوديو سيدار وكلاي',
  baseCurrency: 'EUR',
  timezone: 'Europe/Lisbon',
  location: 'Porto, Portugal',
  ownerName: 'Mara Silva',
  legalName: 'Cedar & Clay Studio (synthetic demo)',
  description: 'Synthetic demo fixtures for a small ceramics studio.',
  descriptionAr: 'بيانات تجريبية خيالية لاستوديو خزف صغير.',
})

const harborLightGoods = createBusinessRecord({
  id: 'harbor-light-goods',
  name: 'Harbor Light Goods',
  nameAr: 'بضائع ضوء المرفأ',
  baseCurrency: 'CAD',
  timezone: 'America/Halifax',
  location: 'Halifax, Nova Scotia',
  ownerName: 'Jonah Reed',
  legalName: 'Harbor Light Goods (synthetic demo)',
  description: 'Synthetic demo fixtures for a coastal goods shop.',
  descriptionAr: 'بيانات تجريبية خيالية لمتجر سلع ساحلي.',
})

function createProductRecord(business, spec) {
  const product = {
    id: spec.id,
    businessId: business.id,
    scope: 'business',
    sku: spec.sku,
    name: localizedText(spec.name, spec.nameAr),
    category: localizedText(spec.category, spec.categoryAr),
    status: 'active',
    price: { amount: spec.price, currency: business.baseCurrency },
    unitCost: { amount: spec.unitCost, currency: business.baseCurrency },
    suggestedPrice: {
      amount: spec.suggestedPrice,
      currency: business.baseCurrency,
    },
    priceElasticity: spec.priceElasticity,
    visual: { tone: spec.tone, monogram: spec.monogram },
    source: { kind: 'seed', dataset: SYNTHETIC_DEMO_DATASET },
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  }

  assertProduct(product)
  return product
}

const cedarProductSpecs = [
  {
    id: 'cedar-mug-01',
    sku: 'CED-101',
    name: 'Speckled Stoneware Mug',
    nameAr: 'كوب حجري منقّط',
    category: 'Cups & mugs',
    categoryAr: 'أكواب وأقداح',
    price: 24,
    unitCost: 9.5,
    suggestedPrice: 27,
    priceElasticity: -1.3,
    monthlySales: 86,
    tone: 'clay',
    monogram: 'SM',
  },
  {
    id: 'cedar-bowl-02',
    sku: 'CED-102',
    name: 'Ash Glaze Serving Bowl',
    nameAr: 'وعاء تقديم بطلاء الرماد',
    category: 'Serving ware',
    categoryAr: 'أواني التقديم',
    price: 42,
    unitCost: 16,
    suggestedPrice: 46,
    priceElasticity: -1.25,
    monthlySales: 41,
    tone: 'sand',
    monogram: 'AB',
  },
  {
    id: 'cedar-vase-03',
    sku: 'CED-103',
    name: 'Hand-thrown Bud Vase',
    nameAr: 'مزهرية براعم مشغولة يدويًا',
    category: 'Home decor',
    categoryAr: 'ديكور المنزل',
    price: 19,
    unitCost: 6.5,
    suggestedPrice: 22,
    priceElasticity: -1.1,
    monthlySales: 64,
    tone: 'sage',
    monogram: 'BV',
  },
]

const harborProductSpecs = [
  {
    id: 'harbor-lantern-01',
    sku: 'HBR-201',
    name: 'Brass Camp Lantern',
    nameAr: 'فانوس تخييم نحاسي',
    category: 'Outdoor lighting',
    categoryAr: 'إضاءة خارجية',
    price: 58,
    unitCost: 24,
    suggestedPrice: 64,
    priceElasticity: -1.15,
    monthlySales: 37,
    tone: 'gold',
    monogram: 'BL',
  },
  {
    id: 'harbor-rope-02',
    sku: 'HBR-202',
    name: 'Braided Dock Rope Coasters',
    nameAr: 'قواعد أكواب من حبل المرفأ المجدول',
    category: 'Table accessories',
    categoryAr: 'إكسسوارات الطاولة',
    price: 21,
    unitCost: 7,
    suggestedPrice: 24,
    priceElasticity: -1.05,
    monthlySales: 112,
    tone: 'blue',
    monogram: 'RC',
  },
  {
    id: 'harbor-blanket-03',
    sku: 'HBR-203',
    name: 'Wool Harbour Throw',
    nameAr: 'بطانية صوف للمرفأ',
    category: 'Textiles',
    categoryAr: 'منسوجات',
    price: 96,
    unitCost: 44,
    suggestedPrice: 105,
    priceElasticity: -1.35,
    monthlySales: 28,
    tone: 'plum',
    monogram: 'HT',
  },
]

function createSalesRecord(business, product, unitsSold) {
  const record = {
    id: `sales-${business.id}-${product.id}-${REFERENCE_PERIOD.start}`,
    businessId: business.id,
    productId: product.id,
    period: { ...REFERENCE_PERIOD },
    unitsSold,
    currency: business.baseCurrency,
    source: { kind: 'seed', dataset: SYNTHETIC_DEMO_DATASET },
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  }

  assertSalesRecord(record)
  return record
}

const cedarProducts = cedarProductSpecs.map((spec) =>
  createProductRecord(cedarAndClay, spec),
)

const harborProducts = harborProductSpecs.map((spec) =>
  createProductRecord(harborLightGoods, spec),
)

const cedarSalesRecords = cedarProducts.map((product, index) =>
  createSalesRecord(cedarAndClay, product, cedarProductSpecs[index].monthlySales),
)

const harborSalesRecords = harborProducts.map((product, index) =>
  createSalesRecord(
    harborLightGoods,
    product,
    harborProductSpecs[index].monthlySales,
  ),
)

export const syntheticDemoBusinesses = Object.freeze([
  cedarAndClay,
  harborLightGoods,
])

export const syntheticDemoProducts = Object.freeze([
  ...cedarProducts,
  ...harborProducts,
])

export const syntheticDemoSalesRecords = Object.freeze([
  ...cedarSalesRecords,
  ...harborSalesRecords,
])
