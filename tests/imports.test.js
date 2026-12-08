import assert from 'node:assert/strict'
import test from 'node:test'
import writeXlsxFile from 'write-excel-file/node'
import {
  WORKSPACE_DATA_STORAGE_KEY,
} from '../src/data/persistence/localDataPersistence.js'
import { createWorkspaceStore } from '../src/data/store/createWorkspaceStore.js'
import {
  buildBusinessEntity,
  buildProductEntity,
} from '../src/features/management/entityFactory.js'
import {
  analyzeImport,
  buildCommitBatch,
  describeMapping,
  detectMapping,
  parseImportDate,
  parseImportFile,
} from '../src/features/imports/index.js'

const STORAGE_KEY = WORKSPACE_DATA_STORAGE_KEY

function createMemoryStorage(initialEntries = {}) {
  const data = new Map(Object.entries(initialEntries))

  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null
    },
    setItem(key, value) {
      data.set(key, String(value))
    },
    removeItem(key) {
      data.delete(key)
    },
    has(key) {
      return data.has(key)
    },
    readJson(key) {
      const raw = data.get(key)
      return raw === undefined ? null : JSON.parse(raw)
    },
  }
}

function createBusiness(store, overrides = {}) {
  const result = buildBusinessEntity(
    {
      nameEn: 'Atlas Goods',
      nameAr: 'بضائع أطلس',
      baseCurrency: 'USD',
      location: 'Amman, Jordan',
      ownerName: 'Sam Rivera',
      ...overrides,
    },
    {
      existingIds: new Set(
        store.getSnapshot().repository.businesses.getAll().map((b) => b.id),
      ),
    },
  )

  assert.equal(result.valid, true, JSON.stringify(result.errors))
  return store.actions.createBusiness(result.entity)
}

function createProduct(store, business, overrides = {}) {
  const result = buildProductEntity(
    {
      sku: 'ATL-100',
      nameEn: 'Canvas Tote',
      nameAr: 'حقيبة قماشية',
      categoryEn: 'Bags',
      categoryAr: 'حقائب',
      price: '32',
      unitCost: '11',
      suggestedPrice: '',
      priceElasticity: '-1.2',
      ...overrides,
    },
    {
      business,
      existingIds: new Set(
        store.getSnapshot().repository.products.getAll().map((p) => p.id),
      ),
    },
  )

  assert.equal(result.valid, true, JSON.stringify(result.errors))
  return store.actions.createProduct(result.entity)
}

async function parseCsv(text, name = 'import.csv') {
  const result = await parseImportFile({
    name,
    size: text.length,
    text: async () => text,
  })

  assert.equal(result.ok, true, JSON.stringify(result.error))
  return result
}

function analyzeParsed(parsed, business, options = {}) {
  const entityType = options.entityType ?? 'product'
  const detected = detectMapping(parsed.headers, entityType)

  return analyzeImport({
    entityType,
    headers: parsed.headers,
    rows: parsed.rows,
    mapping: options.mapping ?? detected.mapping,
    business,
    products: options.products ?? [],
    allProducts: options.allProducts ?? options.products ?? [],
    productPolicy: options.productPolicy ?? 'skip',
    existingProductIds: options.existingProductIds ?? [],
    existingSalesRecordIds: options.existingSalesRecordIds ?? [],
    sourceWarnings: parsed.warnings,
    now: '2026-12-04T10:00:00.000Z',
  })
}

test('parses CSV with a BOM, semicolon delimiters, and Arabic headers', async () => {
  const text =
    '\uFEFFاسم المنتج;رمز المنتج;السعر;تكلفة الوحدة\r\n' +
    'حقيبة قماشية;A-1;32;11\r\n' +
    '\r\n' +
    'وسادة قطنية;A-2;18;6\r\n'

  const parsed = await parseCsv(text)

  assert.equal(parsed.format, 'csv')
  assert.equal(parsed.delimiter, ';')
  assert.deepEqual(parsed.headers, [
    'اسم المنتج',
    'رمز المنتج',
    'السعر',
    'تكلفة الوحدة',
  ])
  assert.equal(parsed.rows.length, 2)
  assert.deepEqual(parsed.rows[0].cells, ['حقيبة قماشية', 'A-1', '32', '11'])
  assert.equal(parsed.rows[1].rowNumber, 4)
  assert.ok(parsed.warnings.some((warning) => warning.code === 'empty_rows_skipped'))
})

test('reports malformed CSV rows without throwing', async () => {
  const parsed = await parseCsv(
    'SKU,Product Name,Price,Unit Cost\n"unclosed,10,4\n',
  )

  assert.equal(parsed.ok, true)
  assert.ok(parsed.warnings.some((warning) => warning.code === 'malformed_rows'))
})

test('parses Excel worksheets and exposes worksheet selection', async () => {
  const buffer = await writeXlsxFile([
    {
      sheet: 'Products',
      data: [
        ['SKU', 'Product Name', 'Price', 'Unit Cost'],
        ['A-1', 'Tote', 32, 11],
      ],
    },
    {
      sheet: 'Sales',
      data: [
        ['Product SKU', 'Period Start', 'Period End', 'Units Sold'],
        [
          'A-1',
          {
            value: new Date(Date.UTC(2026, 0, 1)),
            type: Date,
            format: 'yyyy-mm-dd',
          },
          {
            value: new Date(Date.UTC(2026, 0, 31)),
            type: Date,
            format: 'yyyy-mm-dd',
          },
          40,
        ],
      ],
    },
  ]).toBuffer()

  const defaultResult = await parseImportFile({
    name: 'catalog.xlsx',
    size: buffer.byteLength,
    arrayBuffer: async () => buffer,
  })

  assert.equal(defaultResult.ok, true, JSON.stringify(defaultResult.error))
  assert.deepEqual(defaultResult.sheetNames, ['Products', 'Sales'])
  assert.equal(defaultResult.selectedSheet, 'Products')
  assert.equal(defaultResult.rows[0].cells[0], 'A-1')

  const salesResult = await parseImportFile(
    {
      name: 'catalog.xlsx',
      size: buffer.byteLength,
      arrayBuffer: async () => buffer,
    },
    { sheetName: 'Sales' },
  )

  assert.equal(salesResult.ok, true)
  assert.equal(salesResult.selectedSheet, 'Sales')
  assert.equal(salesResult.rows[0].cells[1], '2026-01-01')
  assert.equal(salesResult.rows[0].cells[2], '2026-01-31')
})

test('detects English and Arabic headers without guessing uncertain mappings', () => {
  const english = detectMapping(
    [
      'SKU',
      'Product Name',
      'Price (USD)',
      'Unit Cost',
      'Category (English)',
      'Ignored',
    ],
    'product',
  )

  assert.equal(english.mapping.sku, 0)
  assert.equal(english.mapping.nameEn, 1)
  assert.equal(english.mapping.price, 2)
  assert.equal(english.mapping.unitCost, 3)
  assert.equal(english.mapping.categoryEn, 4)
  assert.deepEqual(english.ambiguousHeaders, [])

  const englishInfo = describeMapping(
    [
      'SKU',
      'Product Name',
      'Price (USD)',
      'Unit Cost',
      'Category (English)',
      'Ignored',
    ],
    'product',
    english.mapping,
  )
  assert.deepEqual(englishInfo.missingRequired, [])
  assert.deepEqual(englishInfo.unmappedColumnIndexes, [5])

  const arabic = detectMapping(
    ['رمز المنتج', 'اسم المنتج', 'السعر', 'تكلفة الوحدة'],
    'product',
  )
  assert.equal(arabic.mapping.sku, 0)
  assert.equal(arabic.mapping.nameEn, 1)
  assert.equal(arabic.mapping.price, 2)
  assert.equal(arabic.mapping.unitCost, 3)

  const missing = describeMapping(['SKU', 'Name'], 'product', {
    sku: 0,
    nameEn: 1,
  })
  assert.ok(missing.missingRequired.includes('price'))
  assert.ok(missing.missingRequired.includes('unitCost'))
  assert.equal(missing.isComplete, false)
})

test('flags missing sales product reference and units fields', () => {
  const info = describeMapping(
    ['Start Date', 'End Date'],
    'sales',
    { periodStart: 0, periodEnd: 1 },
  )

  assert.ok(info.missingRequired.includes('productReference'))
  assert.ok(info.missingRequired.includes('unitsSold'))
  assert.equal(info.isComplete, false)
})

test('builds product preview counts with row-specific validation errors', async () => {
  const store = createWorkspaceStore()
  const business = createBusiness(store)
  const parsed = await parseCsv(
    [
      'SKU,Product Name,Price,Unit Cost,Currency',
      'A-1,Tote,32,11,USD',
      'A-2,Bad price,not-a-number,5,USD',
      'A-1,Duplicate row,20,8,USD',
    ].join('\n'),
  )

  const analysis = analyzeParsed(parsed, business)

  assert.equal(analysis.totalRows, 3)
  assert.equal(analysis.validCount, 1)
  assert.equal(analysis.invalidCount, 1)
  assert.equal(analysis.duplicateCount, 1)
  assert.equal(analysis.records[1].status, 'invalid')
  assert.ok(
    analysis.records[1].errors.some((error) => error.code === 'invalid_number'),
  )
  assert.equal(analysis.records[2].status, 'duplicate')
  assert.ok(
    analysis.records[2].errors.some(
      (error) => error.code === 'duplicate_in_file',
    ),
  )
  assert.equal(buildCommitBatch(analysis).products.length, 1)
})

test('rejects non-negative price elasticity during import', async () => {
  const store = createWorkspaceStore()
  const business = createBusiness(store)
  const parsed = await parseCsv(
    [
      'SKU,Product Name,Price,Unit Cost,Price Elasticity',
      'A-1,Tote,32,11,23',
    ].join('\n'),
  )

  const analysis = analyzeParsed(parsed, business)

  assert.equal(analysis.validCount, 0)
  assert.equal(analysis.invalidCount, 1)
  assert.ok(
    analysis.records[0].errors.some(
      (error) => error.code === 'invalid_elasticity',
    ),
  )
})

test('rejects a product currency that does not match the business', async () => {
  const store = createWorkspaceStore()
  const business = createBusiness(store)
  const parsed = await parseCsv(
    [
      'SKU,Product Name,Price,Unit Cost,Currency',
      'A-1,Tote,32,11,EUR',
    ].join('\n'),
  )

  const analysis = analyzeParsed(parsed, business)

  assert.equal(analysis.validCount, 0)
  assert.equal(analysis.invalidCount, 1)
  assert.ok(
    analysis.records[0].errors.some(
      (error) => error.code === 'currency_mismatch',
    ),
  )
})

test('skips or explicitly updates an existing product by SKU', async () => {
  const store = createWorkspaceStore({ storage: createMemoryStorage() })
  const business = createBusiness(store)
  const existing = createProduct(store, business)
  const parsed = await parseCsv(
    [
      'SKU,Product Name,Price,Unit Cost',
      'ATL-100,Canvas Tote Updated,45,12',
    ].join('\n'),
  )
  const products = store
    .getSnapshot()
    .repository.products.getByBusinessId(business.id)
  const allProducts = store.getSnapshot().repository.products.getAll()
  const existingProductIds = allProducts.map((product) => product.id)

  const skipped = analyzeParsed(parsed, business, {
    products,
    allProducts,
    existingProductIds,
    productPolicy: 'skip',
  })

  assert.equal(skipped.validCount, 0)
  assert.equal(skipped.duplicateCount, 1)
  assert.ok(
    skipped.records[0].errors.some(
      (error) => error.code === 'duplicate_product_sku',
    ),
  )

  const updated = analyzeParsed(parsed, business, {
    products,
    allProducts,
    existingProductIds,
    productPolicy: 'update',
  })

  assert.equal(updated.validCount, 1)
  assert.equal(updated.updateCount, 1)
  assert.equal(updated.records[0].action, 'update')
  assert.equal(updated.records[0].entity.id, existing.id)

  const batch = buildCommitBatch(updated)
  const committed = store.actions.importRecords({
    businessId: business.id,
    products: batch.products,
    salesRecords: batch.salesRecords,
  })

  assert.equal(committed.products.length, 1)
  assert.equal(committed.products[0].id, existing.id)
  assert.equal(committed.products[0].createdAt, existing.createdAt)
  assert.equal(committed.products[0].price.amount, 45)
  assert.equal(
    store.getSnapshot().repository.products.getByBusinessId(business.id).length,
    1,
  )
})

test('validates sales references, dates, numbers, duplicates, and currency', async () => {
  const store = createWorkspaceStore()
  const businessA = createBusiness(store)
  const businessB = createBusiness(store, {
    nameEn: 'Borealis Supply',
    nameAr: 'بورياليس',
  })
  createProduct(store, businessA, { sku: 'X-A1', nameEn: 'Alpha' })
  createProduct(store, businessB, { sku: 'X-B1', nameEn: 'Beta' })

  const repository = store.getSnapshot().repository
  const products = repository.products.getByBusinessId(businessA.id)
  const allProducts = repository.products.getAll()

  const parsed = await parseCsv(
    [
      'Product SKU,Period Start,Period End,Units Sold,Returns,Currency',
      'X-A1,2026-01-01,2026-01-31,40,2,USD',
      'X-A1,2026-13-01,2026-01-31,10,,USD',
      'X-A1,2026-02-01,2026-02-28,not-a-number,,USD',
      'X-B1,2026-01-01,2026-01-31,5,,USD',
      'MISSING,2026-01-01,2026-01-31,5,,USD',
      'X-A1,2026-01-01,2026-01-31,40,2,USD',
      'X-A1,2026-03-01,2026-03-31,7,,EUR',
    ].join('\n'),
  )

  const analysis = analyzeParsed(parsed, businessA, {
    entityType: 'sales',
    products,
    allProducts,
  })

  assert.equal(analysis.totalRows, 7)
  assert.equal(analysis.validCount, 1)
  assert.equal(analysis.invalidCount, 5)
  assert.equal(analysis.duplicateCount, 1)

  const codes = analysis.records.flatMap((record) =>
    record.errors.map((error) => error.code),
  )
  assert.ok(codes.includes('invalid_date'))
  assert.ok(codes.includes('invalid_number'))
  assert.ok(codes.includes('cross_business_reference'))
  assert.ok(codes.includes('missing_reference'))
  assert.ok(codes.includes('currency_mismatch'))
  assert.ok(codes.includes('duplicate_sales_row'))
  assert.equal(buildCommitBatch(analysis).salesRecords.length, 1)
})

test('accepts unambiguous dates and rejects ambiguous day/month orders', () => {
  assert.deepEqual(parseImportDate('2026-01-31'), { value: '2026-01-31' })
  assert.deepEqual(parseImportDate('2026/1/5'), { value: '2026-01-05' })
  assert.deepEqual(parseImportDate(new Date(Date.UTC(2026, 0, 1))), {
    value: '2026-01-01',
  })
  assert.deepEqual(parseImportDate('31/01/2026'), {
    value: null,
    error: 'invalid_date',
  })
  assert.deepEqual(parseImportDate('2026-02-31'), {
    value: null,
    error: 'invalid_date',
  })
})

test('imports only valid rows atomically and preserves existing records', () => {
  const storage = createMemoryStorage()
  const store = createWorkspaceStore({ storage })
  const business = createBusiness(store)
  const existing = createProduct(store, business)
  const beforeSeedProducts = store
    .getSnapshot()
    .repository.products.getAll()
    .filter((product) => product.source.kind === 'seed').length

  const parsed = {
    headers: ['SKU', 'Product Name', 'Price', 'Unit Cost'],
    rows: [
      { rowNumber: 2, cells: ['A-2', 'Second product', '20', '7'] },
      { rowNumber: 3, cells: ['A-3', 'Bad product', 'oops', '7'] },
    ],
    warnings: [],
  }
  const analysis = analyzeParsed(parsed, business, {
    products: store
      .getSnapshot()
      .repository.products.getByBusinessId(business.id),
    allProducts: store.getSnapshot().repository.products.getAll(),
    existingProductIds: store
      .getSnapshot()
      .repository.products.getAll()
      .map((product) => product.id),
  })

  assert.equal(analysis.validCount, 1)
  assert.equal(analysis.invalidCount, 1)

  // Previewing and validating does not mutate the store.
  assert.equal(
    store.getSnapshot().repository.products.getByBusinessId(business.id).length,
    1,
  )

  const batch = buildCommitBatch(analysis)
  const committed = store.actions.importRecords({
    businessId: business.id,
    products: batch.products,
    salesRecords: batch.salesRecords,
  })

  assert.equal(committed.products.length, 1)
  assert.equal(committed.products[0].sku, 'A-2')

  const products = store
    .getSnapshot()
    .repository.products.getByBusinessId(business.id)
  assert.equal(products.length, 2)
  assert.ok(products.some((product) => product.id === existing.id))
  assert.ok(products.some((product) => product.sku === 'A-2'))
  assert.equal(
    store
      .getSnapshot()
      .repository.products.getAll()
      .filter((product) => product.source.kind === 'seed').length,
    beforeSeedProducts,
  )

  const stored = storage.readJson(STORAGE_KEY)
  assert.equal(stored.products.length, 2)
  assert.ok(stored.products.some((product) => product.sku === 'A-2'))

  const reloaded = createWorkspaceStore({ storage })
  assert.equal(
    reloaded.getSnapshot().repository.products.getByBusinessId(business.id)
      .length,
    2,
  )
  assert.equal(
    reloaded.getSnapshot().repository.products.getAll().length,
    store.getSnapshot().repository.products.getAll().length,
  )
})

test('rejects an invalid batch without changing in-memory or stored data', () => {
  const storage = createMemoryStorage()
  const store = createWorkspaceStore({ storage })
  const business = createBusiness(store)
  const existing = createProduct(store, business)
  const beforeStored = storage.readJson(STORAGE_KEY)
  const beforeIds = store
    .getSnapshot()
    .repository.products.getByBusinessId(business.id)
    .map((product) => product.id)

  assert.throws(
    () =>
      store.actions.importRecords({
        businessId: business.id,
        products: [
          {
            ...existing,
            id: 'bad-cross-business',
            businessId: 'northstar-supply',
          },
        ],
      }),
    (error) => error.code === 'business_mismatch',
  )

  assert.deepEqual(
    store
      .getSnapshot()
      .repository.products.getByBusinessId(business.id)
      .map((product) => product.id),
    beforeIds,
  )
  assert.deepEqual(storage.readJson(STORAGE_KEY), beforeStored)
})

test('keeps the store unchanged when import persistence fails', () => {
  const storage = {
    getItem() {
      return null
    },
    setItem() {
      throw new Error('storage full')
    },
    removeItem() {},
  }
  const store = createWorkspaceStore({ storage })
  const business = createBusiness(store)
  const beforeIds = store
    .getSnapshot()
    .repository.products.getByBusinessId(business.id)
    .map((product) => product.id)
  const parsed = {
    headers: ['SKU', 'Product Name', 'Price', 'Unit Cost'],
    rows: [{ rowNumber: 2, cells: ['A-1', 'Tote', '10', '4'] }],
    warnings: [],
  }
  const analysis = analyzeParsed(parsed, business)
  const batch = buildCommitBatch(analysis)

  assert.throws(
    () =>
      store.actions.importRecords({
        businessId: business.id,
        products: batch.products,
        salesRecords: batch.salesRecords,
      }),
    (error) => error.code === 'storage_write_failed',
  )

  assert.deepEqual(
    store
      .getSnapshot()
      .repository.products.getByBusinessId(business.id)
      .map((product) => product.id),
    beforeIds,
  )
})

test('rejects unsupported files, legacy xls files, and oversized files', async () => {
  const unsupported = await parseImportFile({
    name: 'notes.txt',
    size: 5,
    text: async () => 'hello',
  })
  assert.equal(unsupported.ok, false)
  assert.equal(unsupported.error.code, 'unsupported_file')

  const legacy = await parseImportFile({
    name: 'old.xls',
    size: 5,
    arrayBuffer: async () => new ArrayBuffer(5),
  })
  assert.equal(legacy.ok, false)
  assert.equal(legacy.error.code, 'unsupported_xls')

  const tooLarge = await parseImportFile(
    {
      name: 'large.csv',
      size: 200,
      text: async () => 'a,b\n1,2\n',
    },
    { maxBytes: 100 },
  )
  assert.equal(tooLarge.ok, false)
  assert.equal(tooLarge.error.code, 'file_too_large')
})
