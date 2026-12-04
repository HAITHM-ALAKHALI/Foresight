import {
  businesses,
  defaultBusiness,
  getBusinessById,
} from './businessRegistry.js'
import { parseWorkspaceLocation } from './workspaceRoutes.js'

/**
 * Resolves the active business from a URL pathname without storing business
 * records in React state. The root route and the business list fall back to
 * the existing default business; an unknown business ID becomes not-found.
 */
export function resolveWorkspace(pathname) {
  const { businessId: routeBusinessId, section } =
    parseWorkspaceLocation(pathname)
  const activeBusiness = routeBusinessId
    ? getBusinessById(routeBusinessId)
    : defaultBusiness
  const isNotFound = Boolean(routeBusinessId) && !activeBusiness

  return {
    businesses,
    defaultBusiness,
    activeBusiness,
    business: activeBusiness,
    businessId:
      activeBusiness?.id ?? routeBusinessId ?? defaultBusiness.id,
    routeBusinessId,
    section,
    status: isNotFound ? 'not-found' : 'ready',
    isLoading: false,
    isNotFound,
  }
}
