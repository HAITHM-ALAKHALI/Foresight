import assert from 'node:assert/strict'
import test from 'node:test'
import { getBusinessSwitchTarget } from '../src/features/workspace/businessSwitcher.js'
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

test('exposes the existing business through the Phase 1 legacy adapter', () => {
  assert.equal(defaultBusiness.id, 'northstar-supply')
  assert.equal(defaultBusiness.baseCurrency, 'USD')
  assert.equal(defaultBusiness.name.en, 'Northstar Supply')
  assert.equal(businesses.length, 1)
  assert.equal(businesses[0], defaultBusiness)
  assert.equal(getBusinessById('northstar-supply'), defaultBusiness)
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
  assert.equal(getActiveSection('/'), 'dashboard')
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

  assert.equal(workspace.status, 'ready')
  assert.equal(workspace.activeBusiness, defaultBusiness)
  assert.equal(workspace.activeBusiness, root.activeBusiness)
  assert.equal(workspace.businessId, 'northstar-supply')
  assert.equal(workspace.section, 'overview')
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
})

test('resolves a workspace section from the URL', () => {
  const workspace = resolveWorkspace('/business/northstar-supply/sales')

  assert.equal(workspace.section, 'sales')
  assert.equal(workspace.activeBusiness, defaultBusiness)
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
