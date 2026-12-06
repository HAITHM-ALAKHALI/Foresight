import assert from 'node:assert/strict'
import test from 'node:test'
import { translate } from '../src/i18n/index.js'
import { getBusinessSwitchTarget } from '../src/features/workspace/businessSwitcher.js'
import { localizeBusinessProfile } from '../src/features/workspace/businessDisplay.js'
import {
  businesses,
  defaultBusiness,
  getBusinessById,
} from '../src/features/workspace/businessRegistry.js'
import { resolveWorkspace } from '../src/features/workspace/resolveWorkspace.js'
import {
  BUSINESSES_PATH,
  businessPath,
  getActiveSection,
  parseWorkspaceLocation,
} from '../src/features/workspace/workspaceRoutes.js'

test('exposes the existing business and demo businesses through the repository', () => {
  assert.equal(defaultBusiness.id, 'northstar-supply')
  assert.equal(defaultBusiness.baseCurrency, 'USD')
  assert.equal(defaultBusiness.name.en, 'Northstar Supply')
  assert.deepEqual(
    businesses.map((business) => business.id),
    ['northstar-supply', 'cedar-clay-studio', 'harbor-light-goods'],
  )
  assert.equal(businesses[0], defaultBusiness)
  assert.equal(getBusinessById('northstar-supply'), defaultBusiness)
  assert.equal(getBusinessById('cedar-clay-studio').baseCurrency, 'EUR')
  assert.equal(getBusinessById('harbor-light-goods').baseCurrency, 'CAD')
  assert.equal(getBusinessById('missing-business'), null)
  assert.equal(getBusinessById(null), null)
})

test('builds workspace routes without changing business identity', () => {
  assert.equal(businessPath('northstar-supply'), '/business/northstar-supply')
  assert.equal(
    businessPath('northstar-supply', 'products'),
    '/business/northstar-supply/products',
  )
  assert.equal(BUSINESSES_PATH, '/businesses')
  assert.throws(() => businessPath('', 'products'), TypeError)
  assert.throws(() => businessPath('northstar-supply', 'unknown'), RangeError)
})

test('parses business IDs and sections from workspace URLs', () => {
  assert.deepEqual(parseWorkspaceLocation('/'), {
    businessId: null,
    section: null,
  })
  assert.deepEqual(parseWorkspaceLocation('/businesses'), {
    businessId: null,
    section: null,
  })
  assert.deepEqual(parseWorkspaceLocation('/business/northstar-supply'), {
    businessId: 'northstar-supply',
    section: 'overview',
  })
  assert.deepEqual(
    parseWorkspaceLocation('/business/northstar-supply/products'),
    {
      businessId: 'northstar-supply',
      section: 'products',
    },
  )
})

test('derives the active navigation section from the URL', () => {
  assert.equal(getActiveSection('/'), 'landing')
  assert.equal(getActiveSection('/dashboard'), 'dashboard')
  assert.equal(getActiveSection('/businesses'), 'businesses')
  assert.equal(getActiveSection('/business/northstar-supply'), 'overview')
  assert.equal(
    getActiveSection('/business/northstar-supply/products'),
    'products',
  )
  assert.equal(getActiveSection('/business/northstar-supply/sales'), 'sales')
  assert.equal(
    getActiveSection('/business/northstar-supply/scenarios'),
    'scenarios',
  )
  assert.equal(
    getActiveSection('/business/northstar-supply/settings'),
    'settings',
  )
  assert.equal(
    getActiveSection('/business/northstar-supply/unknown'),
    'notFound',
  )
  assert.equal(getActiveSection('/businesses/unknown'), 'notFound')
  assert.equal(getActiveSection('/unknown'), 'notFound')
})

test('resolves the root route and workspace routes to the same business record', () => {
  const root = resolveWorkspace('/')
  const workspace = resolveWorkspace('/business/northstar-supply')

  assert.equal(root.status, 'ready')
  assert.equal(root.isNotFound, false)
  assert.equal(root.isLoading, false)
  assert.equal(root.activeBusiness, defaultBusiness)
  assert.equal(root.businessId, 'northstar-supply')
  assert.equal(root.products.length, 8)
  assert.equal(root.salesRecords.length, 8)
  assert.equal(root.summary.productCount, 8)
  assert.equal(root.summary.totalUnitsSold, 987)

  assert.equal(workspace.status, 'ready')
  assert.equal(workspace.activeBusiness, defaultBusiness)
  assert.equal(workspace.activeBusiness, root.activeBusiness)
  assert.equal(workspace.businessId, 'northstar-supply')
  assert.equal(workspace.section, 'overview')
  assert.equal(workspace.products, root.products)
  assert.equal(workspace.summary, root.summary)
})

test('resolves invalid business IDs to a not-found workspace state', () => {
  const workspace = resolveWorkspace('/business/not-a-real-business/products')

  assert.equal(workspace.status, 'not-found')
  assert.equal(workspace.isNotFound, true)
  assert.equal(workspace.isLoading, false)
  assert.equal(workspace.activeBusiness, null)
  assert.equal(workspace.business, null)
  assert.equal(workspace.routeBusinessId, 'not-a-real-business')
  assert.equal(workspace.businessId, 'not-a-real-business')
  assert.equal(workspace.section, 'products')
  assert.equal(workspace.products.length, 0)
  assert.equal(workspace.salesRecords.length, 0)
  assert.equal(workspace.summary, null)
})

test('resolves a workspace section from the URL', () => {
  const workspace = resolveWorkspace('/business/northstar-supply/sales')

  assert.equal(workspace.section, 'sales')
  assert.equal(workspace.activeBusiness, defaultBusiness)
})

test('scopes products, sales records, and the summary to the active business', () => {
  const cedar = resolveWorkspace('/business/cedar-clay-studio')
  const harborProducts = resolveWorkspace(
    '/business/harbor-light-goods/products',
  )

  assert.equal(cedar.activeBusiness.id, 'cedar-clay-studio')
  assert.equal(cedar.products.length, 3)
  assert.equal(
    cedar.products.every(
      (product) => product.businessId === 'cedar-clay-studio',
    ),
    true,
  )
  assert.equal(cedar.salesRecords.length, 3)
  assert.equal(
    cedar.salesRecords.every(
      (record) => record.businessId === 'cedar-clay-studio',
    ),
    true,
  )
  assert.equal(cedar.summary.currency, 'EUR')
  assert.equal(cedar.summary.productCount, 3)
  assert.equal(cedar.summary.totalUnitsSold, 191)

  assert.equal(harborProducts.section, 'products')
  assert.equal(harborProducts.activeBusiness.id, 'harbor-light-goods')
  assert.equal(harborProducts.products.length, 3)
  assert.equal(
    harborProducts.products.some(
      (product) => product.businessId === 'northstar-supply',
    ),
    false,
  )
  assert.equal(harborProducts.summary.currency, 'CAD')
  assert.equal(harborProducts.summary.totalUnitsSold, 177)
})

test('resolves the active business records through the supplied repository', () => {
  const customBusiness = {
    id: 'northstar-supply',
    name: { en: 'Injected Business' },
    baseCurrency: 'USD',
    profile: {},
  }
  const customProduct = {
    id: 'injected-product',
    businessId: 'northstar-supply',
  }
  const customSale = { id: 'injected-sale', businessId: 'northstar-supply' }
  const repository = {
    businesses: {
      getAll: () => [customBusiness],
      getById: (id) => (id === 'northstar-supply' ? customBusiness : null),
      getSummary: () => ({
        businessId: 'northstar-supply',
        productCount: 1,
        totalUnitsSold: 5,
      }),
    },
    products: {
      getByBusinessId: () => [customProduct],
    },
    salesRecords: {
      getByBusinessId: () => [customSale],
    },
  }

  const workspace = resolveWorkspace('/', repository)

  assert.equal(workspace.activeBusiness, customBusiness)
  assert.equal(workspace.products[0], customProduct)
  assert.equal(workspace.salesRecords[0], customSale)
  assert.equal(workspace.summary.totalUnitsSold, 5)
})

test('localizes business profile fields without duplicating business records', () => {
  const tAr = (key, params, fallback) =>
    translate('ar', key, params, fallback)
  const tEn = (key, params, fallback) =>
    translate('en', key, params, fallback)

  assert.deepEqual(localizeBusinessProfile(getBusinessById('cedar-clay-studio'), tEn), {
    location: 'Porto, Portugal',
    ownerName: 'Mara Silva',
  })
  assert.deepEqual(localizeBusinessProfile(getBusinessById('cedar-clay-studio'), tAr), {
    location: 'بورتو، البرتغال',
    ownerName: 'مارا سيلفا',
  })
})

test('business switching preserves supported sections and otherwise uses the overview', () => {
  assert.equal(
    getBusinessSwitchTarget('/business/northstar-supply/products', 'other-business'),
    '/business/other-business/products',
  )
  assert.equal(
    getBusinessSwitchTarget('/business/northstar-supply/settings', 'other-business'),
    '/business/other-business/settings',
  )
  assert.equal(getBusinessSwitchTarget('/', 'northstar-supply'), '/business/northstar-supply')
  assert.equal(
    getBusinessSwitchTarget('/businesses', 'northstar-supply'),
    '/business/northstar-supply',
  )
  assert.equal(
    getBusinessSwitchTarget('/business/not-a-real-business/sales', 'northstar-supply'),
    '/business/northstar-supply/sales',
  )
})
