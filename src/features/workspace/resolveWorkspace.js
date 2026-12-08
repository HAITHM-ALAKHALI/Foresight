import { dataRepository } from '../../data/repositories/index.js'
import { DEFAULT_BUSINESS_ID } from './businessRegistry.js'
import { parseWorkspaceLocation } from './workspaceRoutes.js'

const EMPTY_RECORDS = Object.freeze([])

/**
 * Resolves the active business and its scoped records from a URL pathname.
 * Business records stay in the repository; React state only receives references
 * to the already-resolved records.
 */
export function resolveWorkspace(pathname, repository = dataRepository) {
  const { businessId: routeBusinessId, section } =
    parseWorkspaceLocation(pathname)

  const businesses = repository.businesses.getAll()
  const defaultBusiness =
    repository.businesses.getById(DEFAULT_BUSINESS_ID) ?? businesses[0] ?? null
  const activeBusiness = routeBusinessId
    ? repository.businesses.getById(routeBusinessId)
    : defaultBusiness
  const isNotFound = Boolean(routeBusinessId) && !activeBusiness

  const products = activeBusiness
    ? repository.products.getByBusinessId(activeBusiness.id)
    : EMPTY_RECORDS
  const salesRecords = activeBusiness
    ? repository.salesRecords.getByBusinessId(activeBusiness.id)
    : EMPTY_RECORDS
  const scenarios =
    activeBusiness && repository.scenarios
      ? repository.scenarios.getByBusinessId(activeBusiness.id)
      : EMPTY_RECORDS
  const summary = activeBusiness
    ? repository.businesses.getSummary(activeBusiness.id)
    : null

  return {
    businesses,
    defaultBusiness,
    activeBusiness,
    business: activeBusiness,
    businessId:
      activeBusiness?.id ?? routeBusinessId ?? defaultBusiness?.id ?? null,
    routeBusinessId,
    section,
    status: isNotFound ? 'not-found' : 'ready',
    isLoading: false,
    isNotFound,
    products,
    salesRecords,
    scenarios,
    summary,
  }
}
