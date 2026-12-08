import assert from 'node:assert/strict'
import test, { after, before } from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createMemoryRouter, StaticRouter } from 'react-router-dom'
import { createServer } from 'vite'

let vite
let App
let LanguageProvider
let WorkspaceProvider
let createWorkspaceStore
let buildBusinessEntity
let BusinessPriceSimulator
let PricingSimulator
let ScenarioComparisonChart
let DemandDifference
let FeedbackNotice

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  })

  App = (await vite.ssrLoadModule('/src/App.jsx')).default
  LanguageProvider = (
    await vite.ssrLoadModule('/src/i18n/LanguageProvider.jsx')
  ).LanguageProvider
  WorkspaceProvider = (
    await vite.ssrLoadModule('/src/features/workspace/WorkspaceProvider.jsx')
  ).WorkspaceProvider
  createWorkspaceStore = (
    await vite.ssrLoadModule('/src/data/store/createWorkspaceStore.js')
  ).createWorkspaceStore
  buildBusinessEntity = (
    await vite.ssrLoadModule('/src/features/management/entityFactory.js')
  ).buildBusinessEntity
  BusinessPriceSimulator = (
    await vite.ssrLoadModule(
      '/src/features/simulation/components/BusinessPriceSimulator.jsx',
    )
  ).BusinessPriceSimulator
  PricingSimulator = (
    await vite.ssrLoadModule(
      '/src/features/simulation/components/PricingSimulator.jsx',
    )
  ).PricingSimulator
  ScenarioComparisonChart = (
    await vite.ssrLoadModule(
      '/src/features/simulation/components/ScenarioComparisonChart.jsx',
    )
  ).ScenarioComparisonChart
  DemandDifference = (
    await vite.ssrLoadModule(
      '/src/features/simulation/components/DemandDifference.jsx',
    )
  ).DemandDifference
  FeedbackNotice = (
    await vite.ssrLoadModule(
      '/src/features/management/FeedbackNotice.jsx',
    )
  ).FeedbackNotice
})

after(async () => {
  await vite?.close()
})

function renderRoute(pathname, language = 'en', store = null) {
  return renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: pathname },
      React.createElement(
        LanguageProvider,
        { initialLanguage: language },
        React.createElement(
          WorkspaceProvider,
          store ? { store } : null,
          React.createElement(App),
        ),
      ),
    ),
  )
}

function renderElement(element, language = 'en') {
  return renderToStaticMarkup(
    React.createElement(
      LanguageProvider,
      { initialLanguage: language },
      element,
    ),
  )
}

const successFeedback = {
  type: 'success',
  messageKey: 'management.common.successUpdated',
}

test('renders management success feedback in English', () => {
  const markup = renderElement(
    React.createElement(FeedbackNotice, { feedback: successFeedback }),
  )

  assert.match(markup, /Changes saved\./)
  assert.doesNotMatch(markup, /تم حفظ التغييرات/)
})

test('renders management success feedback in Arabic', () => {
  const markup = renderElement(
    React.createElement(FeedbackNotice, { feedback: successFeedback }),
    'ar',
  )

  assert.match(markup, /تم حفظ التغييرات\./)
  assert.doesNotMatch(markup, /Changes saved\./)
})

function getAnchorTag(markup, navId) {
  const attribute = `data-nav="${navId}"`
  const attributeIndex = markup.indexOf(attribute)

  assert.notEqual(attributeIndex, -1, `expected a ${navId} navigation link`)

  const tagStart = markup.lastIndexOf('<a', attributeIndex)
  const tagEnd = markup.indexOf('>', attributeIndex)

  return markup.slice(tagStart, tagEnd + 1)
}

test('renders the public landing page at the root route', () => {
  const markup = renderRoute('/')

  assert.match(markup, /data-page="landing"/)
  assert.match(markup, /business decision support platform/i)
  assert.match(markup, /See the impact before you decide/)
  assert.match(markup, /Pricing decision simulation/)
  assert.match(markup, /first available decision tool/i)
  assert.doesNotMatch(markup, /monthly sales baseline/i)
  assert.match(markup, /href="\/dashboard"/)
  assert.doesNotMatch(markup, /data-page="dashboard"/)
  assert.doesNotMatch(markup, /data-nav="dashboard"/)
})

test('renders the existing dashboard at /dashboard', () => {
  const markup = renderRoute('/dashboard')

  assert.match(markup, /data-page="dashboard"/)
  assert.match(markup, /Northstar Supply/)
  assert.match(markup, /24,908/)
  assert.match(markup, /Pricing Scenario Simulator/)
  assert.match(markup, /id="scenarios"/)
  assert.match(getAnchorTag(markup, 'dashboard'), /aria-current="page"/)
})

test('primary calls to action point visitors to the dashboard', () => {
  const markup = renderRoute('/')

  assert.match(markup, />Open dashboard</)
  assert.match(markup, /href="\/dashboard"/)
  assert.match(markup, /href="#landing-features"/)
  assert.equal((markup.match(/href="\/dashboard"/g) ?? []).length >= 3, true)
})

test('renders the landing page in Arabic', () => {
  const markup = renderRoute('/', 'ar')

  assert.match(markup, /data-page="landing"/)
  assert.match(markup, /منصة دعم قرارات الأعمال/)
  assert.match(markup, /اعرف الأثر قبل أن تتخذ القرار/)
  assert.match(markup, /فتح لوحة التحكم/)
  assert.doesNotMatch(markup, /خط الأساس الشهري/)
  assert.match(markup, /href="\/dashboard"/)
  assert.doesNotMatch(markup, /See the impact before you decide/)
})

test('keeps the existing business routes available', () => {
  const routes = [
    '/businesses',
    '/business/northstar-supply',
    '/business/northstar-supply/products',
    '/business/northstar-supply/sales',
    '/business/northstar-supply/imports',
    '/business/northstar-supply/scenarios',
    '/business/northstar-supply/settings',
  ]

  for (const pathname of routes) {
    const markup = renderRoute(pathname)
    assert.match(
      markup,
      /data-page="(businesses|business-overview|products|sales|imports|scenarios|settings)"/,
      `expected ${pathname} to render a workspace page`,
    )
    assert.doesNotMatch(markup, /data-page="landing"/)
  }
})

test('renders explicit run controls and no pre-run simulation results', () => {
  const markup = renderRoute('/dashboard', 'en')

  assert.match(markup, /Run the simulation to compare scenarios/)
  assert.match(markup, /Results update only when you run/)
  assert.match(markup, /type="submit"/)
  assert.match(markup, /Run simulation/)
  assert.doesNotMatch(markup, /Estimated demand \(Q1\)/)
  assert.doesNotMatch(markup, /sim-live-notice/)
})

test('uses real workspace routes in the sidebar', () => {
  const markup = renderRoute('/dashboard')

  assert.match(markup, /href="\/businesses"/)
  assert.match(
    markup,
    /href="\/business\/northstar-supply\/products"/,
  )
  assert.match(markup, /href="\/business\/northstar-supply\/sales"/)
  assert.match(
    markup,
    /href="\/business\/northstar-supply\/scenarios"/,
  )
  assert.match(
    markup,
    /href="\/business\/northstar-supply\/settings"/,
  )
  assert.doesNotMatch(markup, /href="#dashboard"/)
})

test('navigates home from the sidebar brand and Home item', () => {
  const markup = renderRoute('/dashboard')

  assert.match(markup, /<a class="brand"[^>]*href="\/"/)
  assert.match(getAnchorTag(markup, 'home'), /href="\/"/)
  assert.doesNotMatch(getAnchorTag(markup, 'home'), /aria-current="page"/)
  assert.match(getAnchorTag(markup, 'dashboard'), /href="\/dashboard"/)
  assert.match(getAnchorTag(markup, 'dashboard'), /aria-current="page"/)
})

test('keeps the Home item linked to the landing page from business routes', () => {
  const markup = renderRoute('/business/northstar-supply')

  assert.match(getAnchorTag(markup, 'home'), /href="\/"/)
  assert.match(getAnchorTag(markup, 'dashboard'), /href="\/business\/northstar-supply"/)
})

test('renders the Home navigation in Arabic', () => {
  const markup = renderRoute('/dashboard', 'ar')

  assert.match(markup, /<a class="brand"[^>]*href="\/"/)
  assert.match(getAnchorTag(markup, 'home'), /href="\/"/)
  assert.match(markup, /<span>الرئيسية<\/span>/)
  assert.match(getAnchorTag(markup, 'dashboard'), /href="\/dashboard"/)
})

test('renders every repository business in the business list', () => {
  const markup = renderRoute('/businesses')

  assert.match(markup, /data-page="businesses"/)
  assert.match(markup, /Current workspace/)
  assert.match(markup, /href="\/business\/northstar-supply"/)
  assert.match(markup, /href="\/business\/cedar-clay-studio"/)
  assert.match(markup, /href="\/business\/harbor-light-goods"/)
  assert.match(markup, /Cedar &amp; Clay Studio/)
  assert.match(markup, /Harbor Light Goods/)
  assert.match(markup, /SYNTHETIC DEMO/)
  assert.equal((markup.match(/class="business-card"/g) ?? []).length, 3)
})

test('renders the business overview on direct navigation', () => {
  const markup = renderRoute('/business/northstar-supply')

  assert.match(markup, /data-page="business-overview"/)
  assert.match(markup, /Northstar Supply/)
  assert.match(markup, /USD/)
  assert.match(markup, /Portland, Oregon/)
  assert.match(markup, /Recorded units/)
  assert.match(markup, /987/)
  assert.doesNotMatch(markup, /data-page="dashboard"/)
  assert.match(getAnchorTag(markup, 'dashboard'), /aria-current="page"/)
  assert.match(
    getAnchorTag(markup, 'dashboard'),
    /href="\/business\/northstar-supply"/,
  )
})

test('renders a demo business with its own repository summary', () => {
  const markup = renderRoute('/business/cedar-clay-studio')

  assert.match(markup, /data-page="business-overview"/)
  assert.match(markup, /Cedar &amp; Clay Studio/)
  assert.match(markup, /EUR/)
  assert.match(markup, /Porto, Portugal/)
  assert.match(markup, /Mara Silva/)
  assert.match(markup, /191/)
  assert.match(markup, /SYNTHETIC DEMO/)
  assert.doesNotMatch(markup, /Portland, Oregon/)
  assert.match(
    getAnchorTag(markup, 'dashboard'),
    /href="\/business\/cedar-clay-studio"/,
  )
})

test('renders user-created businesses with management controls', () => {
  const store = createWorkspaceStore()
  const result = buildBusinessEntity(
    {
      nameEn: 'Atlas Goods',
      nameAr: 'بضائع أطلس',
      baseCurrency: 'USD',
      location: 'Amman, Jordan',
      ownerName: 'Sam Rivera',
    },
    { existingIds: new Set() },
  )

  assert.equal(result.valid, true, JSON.stringify(result.errors))
  const business = store.actions.createBusiness(result.entity)

  const listMarkup = renderRoute('/businesses', 'en', store)
  assert.match(listMarkup, /Atlas Goods/)
  assert.match(listMarkup, /USER DATA/)
  assert.match(listMarkup, /Add business/)
  assert.match(listMarkup, / Edit<\/button>/)
  assert.match(listMarkup, / Delete<\/button>/)
  assert.equal((listMarkup.match(/class="business-card"/g) ?? []).length, 4)

  const overviewMarkup = renderRoute(`/business/${business.id}`, 'en', store)
  assert.match(overviewMarkup, /data-page="business-overview"/)
  assert.match(overviewMarkup, /Atlas Goods/)
  assert.match(overviewMarkup, /stored locally in this browser/)

  const productsMarkup = renderRoute(
    `/business/${business.id}/products`,
    'en',
    store,
  )
  assert.match(productsMarkup, /data-page="products"/)
  assert.match(productsMarkup, /No products yet/)
  assert.match(productsMarkup, /Add product/)
})

test('renders the imports page with file selection in English and Arabic', () => {
  const store = createWorkspaceStore()
  const result = buildBusinessEntity(
    {
      nameEn: 'Atlas Goods',
      nameAr: 'بضائع أطلس',
      baseCurrency: 'USD',
      location: 'Amman, Jordan',
      ownerName: 'Sam Rivera',
    },
    { existingIds: new Set() },
  )

  assert.equal(result.valid, true, JSON.stringify(result.errors))
  const business = store.actions.createBusiness(result.entity)

  const englishMarkup = renderRoute(
    `/business/${business.id}/imports`,
    'en',
    store,
  )
  assert.match(englishMarkup, /data-page="imports"/)
  assert.match(englishMarkup, /Import data/)
  assert.match(englishMarkup, /type="file"/)
  assert.match(englishMarkup, /CSV \(\.csv\)/)
  assert.match(
    getAnchorTag(englishMarkup, 'imports'),
    new RegExp(`href="/business/${business.id}/imports"`),
  )

  const arabicMarkup = renderRoute(
    `/business/${business.id}/imports`,
    'ar',
    store,
  )
  assert.match(arabicMarkup, /data-page="imports"/)
  assert.match(arabicMarkup, /الاستيراد/)
  assert.match(arabicMarkup, /نوع السجل/)
  assert.match(arabicMarkup, /الملف المصدر/)
  assert.match(arabicMarkup, /CSV \(\.csv\)/)

  const demoMarkup = renderRoute('/business/northstar-supply/imports', 'en')
  assert.match(demoMarkup, /read-only synthetic demo business/)
})

test('renders demo business sales on direct navigation', () => {
  const markup = renderRoute('/business/harbor-light-goods/sales')

  assert.match(markup, /data-page="sales"/)
  assert.match(markup, /Read-only demo record/)
  assert.match(markup, /SYNTHETIC DEMO/)
  assert.match(
    getAnchorTag(markup, 'sales'),
    /href="\/business\/harbor-light-goods\/sales"/,
  )
})

test('renders read-only products for a demo business', () => {
  const markup = renderRoute('/business/northstar-supply/products')

  assert.match(markup, /data-page="products"/)
  assert.match(markup, /Woven Market Tote/)
  assert.match(markup, /Read-only demo record/)
  assert.doesNotMatch(markup, /Add product/)
})

test('renders a simulate price action for business products', () => {
  const markup = renderRoute('/business/northstar-supply/products')

  assert.match(markup, /data-action="simulate-price"/)
  assert.match(markup, /Simulate price/)
  assert.doesNotMatch(markup, /Estimated demand \(Q1\)/)
})

test('renders the simulate price action in Arabic', () => {
  const markup = renderRoute('/business/harbor-light-goods/products', 'ar')

  assert.match(markup, /data-action="simulate-price"/)
  assert.match(markup, /محاكاة السعر/)
})

const simulationProduct = {
  id: 'product-simulation',
  businessId: 'business-simulation',
  scope: 'business',
  sku: 'SIM-101',
  name: { en: 'Speckled Mug', ar: 'كوب منقّط' },
  category: { en: 'Cups & mugs', ar: 'أكواب وأقداح' },
  status: 'active',
  price: { amount: 25, currency: 'EUR' },
  unitCost: { amount: 10, currency: 'EUR' },
  suggestedPrice: { amount: 29, currency: 'EUR' },
  source: { kind: 'manual' },
}

const simulationSales = [
  {
    id: 'sale-simulation-1',
    businessId: 'business-simulation',
    productId: 'product-simulation',
    period: {
      start: '2024-01-01',
      end: '2024-03-31',
      granularity: 'month',
    },
    unitsSold: 90,
    currency: 'EUR',
    source: { kind: 'manual' },
  },
]

function renderBusinessSimulator(salesRecords, language = 'en') {
  return renderElement(
    React.createElement(BusinessPriceSimulator, {
      business: { id: 'business-simulation' },
      products: [simulationProduct],
      salesRecords,
      selectedProductId: 'product-simulation',
      onSelectProduct: () => {},
      onClose: () => {},
    }),
    language,
  )
}

test('renders the business simulator without pre-run results', () => {
  const markup = renderBusinessSimulator(simulationSales)

  assert.match(markup, /Simulate price for Speckled Mug/)
  assert.match(markup, /Computed from sales history/)
  assert.match(markup, /Run simulation/)
  assert.match(markup, /Results update only when you run/)
  assert.match(markup, /E = -1\.2/)
  assert.doesNotMatch(markup, /Estimated demand \(Q1\)/)
  assert.doesNotMatch(markup, /Coffee Benchmark/)
})

test('asks for a manual monthly baseline when a product has no sales history', () => {
  const markup = renderBusinessSimulator([])

  assert.match(markup, /Monthly sales baseline required/)
  assert.match(markup, /id="business-simulation-monthly-units"/)
  assert.match(markup, /No sales records exist for this product/)
  assert.doesNotMatch(markup, /Run simulation/)
})

test('marks a stored non-negative business elasticity as unsupported', () => {
  const product = { ...simulationProduct, priceElasticity: 23 }
  const markup = renderElement(
    React.createElement(BusinessPriceSimulator, {
      business: { id: 'business-simulation' },
      products: [product],
      salesRecords: simulationSales,
      selectedProductId: product.id,
      onSelectProduct: () => {},
      onClose: () => {},
    }),
  )

  assert.match(markup, /not supported/)
  assert.match(markup, /Price elasticity must be a finite negative number/)
})

test('renders the business simulator in Arabic', () => {
  const markup = renderBusinessSimulator(simulationSales, 'ar')

  assert.match(markup, /محاكاة السعر لـ كوب منقّط/)
  assert.match(markup, /تشغيل المحاكاة/)
  assert.match(markup, /محسوب من سجل المبيعات/)
  assert.doesNotMatch(markup, /Estimated demand \(Q1\)/)
})

test('warns about a stored non-negative elasticity in English and Arabic', () => {
  const legacyProduct = {
    id: 'legacy-elasticity',
    name: 'Legacy Product',
    category: 'Goods',
    sku: 'LEG-1',
    price: 3,
    unitCost: 24,
    monthlySales: 120,
    priceElasticity: 23,
    suggestedPrice: 17.01,
    currency: 'USD',
    monogram: 'L',
  }
  const element = React.createElement(PricingSimulator, {
    products: [legacyProduct],
    selectedProduct: legacyProduct,
    proposedPriceInput: '17.01',
    storeCurrency: 'USD',
    onSelectProduct: () => {},
    onChangeProposedPrice: () => {},
  })

  const english = renderElement(element)
  assert.match(english, /Price elasticity must be a finite negative number/)
  assert.match(english, />23</)

  const arabic = renderElement(element, 'ar')
  assert.match(arabic, /مرونة السعر/)
  assert.doesNotMatch(arabic, /Price elasticity must be a finite negative number/)
})

test('renders compact notation for very large baseline values', () => {
  const largeProduct = {
    id: 'large-product',
    name: 'Large Product',
    category: 'Goods',
    sku: 'BIG-1',
    price: 100,
    unitCost: 40,
    monthlySales: 1e12,
    priceElasticity: -1.2,
    suggestedPrice: 110,
    currency: 'USD',
    monogram: 'B',
  }
  const markup = renderElement(
    React.createElement(PricingSimulator, {
      products: [largeProduct],
      selectedProduct: largeProduct,
      proposedPriceInput: '110',
      storeCurrency: 'USD',
      onSelectProduct: () => {},
      onChangeProposedPrice: () => {},
    }),
  )

  assert.match(markup, /1T/)
  assert.match(markup, /\$100T/)
  assert.doesNotMatch(markup, /1,000,000,000,000/)
})

test('renders sub-unit demand in the comparison chart', () => {
  const current = {
    price: 5,
    unitCost: 100,
    quantity: 12,
    revenue: 60,
    totalCost: 1200,
    grossProfit: -1140,
    profitMargin: -1900,
  }
  const proposed = {
    price: 10,
    unitCost: 100,
    quantity: 0.00001144,
    revenue: 0.0001144,
    totalCost: 0.001144,
    grossProfit: -0.0010296,
    profitMargin: -900,
  }
  const change = (direction, percentChange) => ({ direction, percentChange })
  const changes = {
    revenue: change('decrease', -99.99),
    totalCost: change('decrease', -99.99),
    grossProfit: change('increase', 99.99),
    quantity: change('decrease', -99.99),
  }

  const markup = renderElement(
    React.createElement(ScenarioComparisonChart, {
      current,
      proposed,
      changes,
      currencyCode: 'USD',
    }),
  )

  assert.match(markup, /0\.00001144/)
  assert.match(markup, /-&lt;\$0\.01/)
  assert.doesNotMatch(markup, />0 units</)

  const arabic = renderElement(
    React.createElement(ScenarioComparisonChart, {
      current,
      proposed,
      changes,
      currencyCode: 'USD',
    }),
    'ar',
  )

  assert.match(arabic, /<bdi dir="ltr">\(−100\.0%\)<\/bdi>/)
  assert.match(arabic, /-&lt;\$0\.01/)
})

test('isolates Arabic demand difference numbers from the unit and percentage', () => {
  const markup = renderElement(
    React.createElement(DemandDifference, {
      difference: -12,
      percentage: -100,
    }),
    'ar',
  )

  assert.match(markup, /<bdi dir="ltr">−12<\/bdi>/)
  assert.match(markup, /وحدة/)
  assert.match(markup, /<bdi dir="ltr">\(−100\.0%\)<\/bdi>/)
  assert.doesNotMatch(markup, /<bdi dir="ltr">−12 وحدة/)
})

test('isolates positive Arabic demand difference percentages', () => {
  const markup = renderElement(
    React.createElement(DemandDifference, {
      difference: 4,
      percentage: 12.5,
    }),
    'ar',
  )

  assert.match(markup, /<bdi dir="ltr">\+4<\/bdi>/)
  assert.match(markup, /<bdi dir="ltr">\(\+12\.5%\)<\/bdi>/)
})

test('keeps English demand difference formatting unchanged', () => {
  const markup = renderElement(
    React.createElement(DemandDifference, {
      difference: -12,
      percentage: -100,
    }),
    'en',
  )

  assert.match(
    markup,
    /<bdi dir="ltr">−12<\/bdi>\s*units\s*<bdi dir="ltr">\(−100\.0%\)<\/bdi>/,
  )
})

test('renders every remaining workspace placeholder route on direct navigation', () => {
  const routes = [
    ['scenarios', /Saved scenarios are coming later/],
    ['settings', /Business settings are coming later/],
  ]

  for (const [section, text] of routes) {
    const markup = renderRoute(`/business/northstar-supply/${section}`)

    assert.match(markup, new RegExp(`data-page="${section}"`))
    assert.match(markup, text)
    assert.match(markup, /COMING SOON/)
  }
})

test('marks the active navigation item from the current URL', () => {
  const productsMarkup = renderRoute('/business/northstar-supply/products')
  const settingsMarkup = renderRoute('/business/northstar-supply/settings')

  assert.match(getAnchorTag(productsMarkup, 'products'), /aria-current="page"/)
  assert.doesNotMatch(
    getAnchorTag(productsMarkup, 'dashboard'),
    /aria-current="page"/,
  )
  assert.match(getAnchorTag(settingsMarkup, 'settings'), /aria-current="page"/)
})

test('renders a business not-found state for invalid business IDs', () => {
  const markup = renderRoute('/business/not-a-real-business/products')

  assert.match(markup, /data-page="business-not-found"/)
  assert.match(markup, /Business not found/)
  assert.match(markup, /not-a-real-business/)
  assert.doesNotMatch(markup, /data-page="dashboard"/)
  assert.doesNotMatch(markup, /data-page="products"/)
})

test('renders a not-found page for unknown routes', () => {
  const markup = renderRoute('/this/route/does/not/exist')

  assert.match(markup, /data-page="not-found"/)
  assert.match(markup, /Page not found/)
  assert.match(markup, /Back to dashboard/)
  assert.match(markup, /href="\/dashboard"/)
})

test('renders the business switcher with currently available businesses', () => {
  const markup = renderRoute('/dashboard')
  const switcherStart = markup.indexOf('data-business-switcher')
  const switcherEnd = markup.indexOf('</select>', switcherStart)
  const switcher = markup.slice(switcherStart, switcherEnd)

  assert.notEqual(switcherStart, -1)
  assert.match(switcher, /<select/)
  assert.match(switcher, /aria-label="Switch business"/)
  assert.match(switcher, /<option value="northstar-supply"/)
  assert.match(switcher, /<option value="cedar-clay-studio"/)
  assert.match(switcher, /<option value="harbor-light-goods"/)
  assert.match(switcher, /Cedar &amp; Clay Studio/)
  assert.match(switcher, /Harbor Light Goods/)
  assert.equal((switcher.match(/<option/g) ?? []).length, 3)
})

test('renders Arabic route content and navigation labels', () => {
  const markup = renderRoute('/business/northstar-supply/products', 'ar')

  assert.match(markup, /data-page="products"/)
  assert.match(markup, /المنتجات/)
  assert.match(markup, /أدر المنتجات/)
  assert.match(markup, /aria-label="تبديل النشاط التجاري"/)
  assert.doesNotMatch(markup, /Manage the products/)
})

test('renders English route content and navigation labels', () => {
  const markup = renderRoute('/business/northstar-supply/products', 'en')

  assert.match(markup, /data-page="products"/)
  assert.match(markup, />Products</)
  assert.match(markup, /Manage the products/)
  assert.doesNotMatch(markup, /أدر المنتجات/)
})

test('renders Arabic business details for a demo business', () => {
  const markup = renderRoute('/business/cedar-clay-studio', 'ar')

  assert.match(markup, /data-page="business-overview"/)
  assert.match(markup, /استوديو سيدار وكلاي/)
  assert.match(markup, /بورتو، البرتغال/)
  assert.match(markup, /مارا سيلفا/)
  assert.match(markup, /EUR/)
  assert.match(markup, /بيانات تجريبية/)
  assert.doesNotMatch(markup, /Porto, Portugal/)
})

test('supports back and forward navigation across workspace routes', async () => {
  const router = createMemoryRouter(
    [
      { path: '/', element: React.createElement('div') },
      {
        path: '/business/:businessId/*',
        element: React.createElement('div'),
      },
    ],
    {
      initialEntries: ['/', '/business/northstar-supply/products'],
      initialIndex: 1,
    },
  )

  assert.equal(
    router.state.location.pathname,
    '/business/northstar-supply/products',
  )

  await router.navigate(-1)
  assert.equal(router.state.location.pathname, '/')

  await router.navigate(1)
  assert.equal(
    router.state.location.pathname,
    '/business/northstar-supply/products',
  )
})
