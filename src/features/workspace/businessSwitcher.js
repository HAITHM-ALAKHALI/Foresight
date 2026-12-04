import { businessPath, parseWorkspaceLocation } from './workspaceRoutes.js'

const PRESERVED_SECTIONS = new Set([
  'products',
  'sales',
  'scenarios',
  'settings',
])

// Switching businesses should keep the person in the same part of the
// workspace when that section exists. Everything else lands on the overview.
export function getBusinessSwitchTarget(pathname, businessId) {
  const { section } = parseWorkspaceLocation(pathname)
  const nextSection = PRESERVED_SECTIONS.has(section) ? section : 'overview'

  return businessPath(businessId, nextSection)
}
