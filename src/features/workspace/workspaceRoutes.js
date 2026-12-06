import { matchPath } from 'react-router-dom'

export const DASHBOARD_PATH = '/dashboard'
export const BUSINESSES_PATH = '/businesses'
export const BUSINESS_ROUTE_PATTERN = '/business/:businessId/*'

export const WORKSPACE_SECTIONS = Object.freeze([
  'overview',
  'products',
  'sales',
  'imports',
  'scenarios',
  'settings',
])

export function businessPath(businessId, section = 'overview') {
  if (typeof businessId !== 'string' || businessId.trim() === '') {
    throw new TypeError('A business ID is required to build a workspace route.')
  }

  if (!WORKSPACE_SECTIONS.includes(section)) {
    throw new RangeError(`Unsupported workspace section: ${section}`)
  }

  const basePath = `/business/${encodeURIComponent(businessId)}`
  return section === 'overview' ? basePath : `${basePath}/${section}`
}

export function parseWorkspaceLocation(pathname) {
  if (typeof pathname !== 'string') {
    return { businessId: null, section: null }
  }

  const match = matchPath(BUSINESS_ROUTE_PATTERN, pathname)
  if (!match) {
    return { businessId: null, section: null }
  }

  const nestedPath = match.params['*'] ?? ''
  const section = nestedPath.split('/').filter(Boolean)[0] ?? 'overview'

  return {
    businessId: match.params.businessId ?? null,
    section,
  }
}

export function getActiveSection(pathname) {
  if (pathname === DASHBOARD_PATH) {
    return 'dashboard'
  }

  if (pathname === '/') {
    return 'landing'
  }

  if (pathname === BUSINESSES_PATH) {
    return 'businesses'
  }

  const { section } = parseWorkspaceLocation(pathname)
  return WORKSPACE_SECTIONS.includes(section) ? section : 'notFound'
}
