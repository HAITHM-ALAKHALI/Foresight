/**
 * Import destination fields and the exact header aliases we recognize.
 *
 * Mapping is deliberately conservative: only an exact, normalized header match
 * is suggested. Anything else stays unmapped until the person chooses it, so we
 * never guess which column contains a price, product reference, or date.
 */

export const IMPORT_ENTITY_TYPES = Object.freeze(['product', 'sales'])

const PRODUCT_FIELDS = Object.freeze([
  {
    key: 'sku',
    required: true,
    labelKey: 'management.fields.sku',
    aliases: [
      'sku',
      'product sku',
      'item sku',
      'product code',
      'item code',
      'code',
      'product id',
      'item id',
      'رمز المنتج',
      'كود المنتج',
      'رمز الصنف',
      'كود الصنف',
      'الرمز',
      'المعرف',
    ],
  },
  {
    key: 'nameEn',
    required: true,
    labelKey: 'management.fields.nameEn',
    aliases: [
      'name',
      'product name',
      'item name',
      'name en',
      'name english',
      'english name',
      'اسم',
      'اسم المنتج',
      'اسم الصنف',
      'الاسم',
      'الاسم الانجليزي',
      'الاسم بالانجليزية',
      'اسم بالانجليزية',
    ],
  },
  {
    key: 'nameAr',
    required: false,
    labelKey: 'management.fields.nameAr',
    aliases: [
      'name ar',
      'name arabic',
      'arabic name',
      'الاسم العربي',
      'اسم المنتج بالعربية',
      'الاسم بالعربية',
    ],
  },
  {
    key: 'categoryEn',
    required: false,
    labelKey: 'management.fields.categoryEn',
    aliases: [
      'category',
      'category en',
      'category english',
      'english category',
      'product category',
      'الفئة',
      'التصنيف',
      'فئة المنتج',
      'الفئة بالانجليزية',
    ],
  },
  {
    key: 'categoryAr',
    required: false,
    labelKey: 'management.fields.categoryAr',
    aliases: [
      'category ar',
      'category arabic',
      'arabic category',
      'الفئة العربية',
      'التصنيف العربي',
    ],
  },
  {
    key: 'price',
    required: true,
    labelKey: 'management.fields.price',
    aliases: [
      'price',
      'selling price',
      'current price',
      'retail price',
      'unit price',
      'sale price',
      'السعر',
      'سعر البيع',
      'السعر الحالي',
      'سعر الوحدة',
      'سعر التجزئة',
    ],
  },
  {
    key: 'unitCost',
    required: true,
    labelKey: 'management.fields.unitCost',
    aliases: [
      'unit cost',
      'cost',
      'cost price',
      'purchase cost',
      'cost per unit',
      'التكلفة',
      'سعر التكلفة',
      'تكلفة الوحدة',
      'تكلفة الشراء',
    ],
  },
  {
    key: 'suggestedPrice',
    required: false,
    labelKey: 'management.fields.suggestedPrice',
    aliases: [
      'suggested price',
      'msrp',
      'recommended price',
      'السعر المقترح',
      'السعر الموصى به',
    ],
  },
  {
    key: 'priceElasticity',
    required: false,
    labelKey: 'management.fields.priceElasticity',
    aliases: [
      'price elasticity',
      'elasticity',
      'elasticity coefficient',
      'مرونة السعر',
      'معامل المرونة',
    ],
  },
  {
    key: 'currency',
    required: false,
    labelKey: 'management.fields.currency',
    aliases: ['currency', 'currency code', 'iso currency', 'العملة', 'رمز العملة'],
  },
])

const SALES_FIELDS = Object.freeze([
  {
    key: 'productSku',
    required: false,
    requiredGroup: 'productReference',
    labelKey: 'management.fields.productSku',
    aliases: [
      'product sku',
      'sku',
      'product code',
      'item code',
      'item sku',
      'رمز المنتج',
      'كود المنتج',
      'رمز الصنف',
      'كود الصنف',
    ],
  },
  {
    key: 'productId',
    required: false,
    requiredGroup: 'productReference',
    labelKey: 'management.fields.productId',
    aliases: [
      'product id',
      'item id',
      'product identifier',
      'معرف المنتج',
      'معرف الصنف',
      'رقم المنتج',
    ],
  },
  {
    key: 'periodStart',
    required: true,
    labelKey: 'management.fields.periodStart',
    aliases: [
      'period start',
      'start date',
      'date from',
      'from date',
      'from',
      'start',
      'تاريخ البداية',
      'من تاريخ',
      'بداية الفترة',
      'تاريخ البدء',
    ],
  },
  {
    key: 'periodEnd',
    required: true,
    labelKey: 'management.fields.periodEnd',
    aliases: [
      'period end',
      'end date',
      'date to',
      'to date',
      'to',
      'end',
      'تاريخ النهاية',
      'الى تاريخ',
      'إلى تاريخ',
      'نهاية الفترة',
      'تاريخ الانتهاء',
    ],
  },
  {
    key: 'granularity',
    required: false,
    labelKey: 'management.fields.granularity',
    aliases: [
      'granularity',
      'period granularity',
      'period type',
      'frequency',
      'الدورية',
      'نوع الفترة',
      'التكرار',
    ],
  },
  {
    key: 'unitsSold',
    required: true,
    labelKey: 'management.fields.unitsSold',
    aliases: [
      'units sold',
      'units',
      'quantity',
      'qty',
      'sold units',
      'unit sales',
      'الكمية',
      'الوحدات المباعة',
      'الكمية المباعة',
      'عدد الوحدات',
    ],
  },
  {
    key: 'returnsUnits',
    required: false,
    labelKey: 'management.fields.returnsUnits',
    aliases: [
      'returns',
      'returned units',
      'returns units',
      'return units',
      'المرتجعات',
      'الوحدات المرتجعة',
      'الكمية المرتجعة',
    ],
  },
  {
    key: 'currency',
    required: false,
    labelKey: 'management.fields.currency',
    aliases: ['currency', 'currency code', 'iso currency', 'العملة', 'رمز العملة'],
  },
])

const FIELDS_BY_ENTITY = Object.freeze({
  product: PRODUCT_FIELDS,
  sales: SALES_FIELDS,
})

const REQUIRED_GROUPS = Object.freeze({
  product: [],
  sales: [{ key: 'productReference', fieldKeys: ['productSku', 'productId'] }],
})

export function getEntityFields(entityType) {
  const fields = FIELDS_BY_ENTITY[entityType]

  if (!fields) {
    throw new RangeError(`Unsupported import entity type: ${entityType}`)
  }

  return fields
}

export function getRequiredGroups(entityType) {
  return REQUIRED_GROUPS[entityType] ?? []
}

/**
 * Normalizes a header for exact alias comparison. This handles BOMs, casing,
 * punctuation, parenthetical hints such as "Price (USD)", underscores, and
 * Arabic diacritics without changing the underlying source text.
 */
export function normalizeHeader(value) {
  return String(value ?? '')
    .replace(/^\uFEFF/, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[_/\\-]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

const ALL_ALIASES = new Set(
  [...PRODUCT_FIELDS, ...SALES_FIELDS].flatMap((field) =>
    field.aliases.map(normalizeHeader),
  ),
)

export function isKnownImportHeader(value) {
  return ALL_ALIASES.has(normalizeHeader(value))
}

export function getFieldLabelKey(field) {
  return field.labelKey
}
