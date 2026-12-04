import { dataRepository } from '../../data/repositories/index.js'

export const DEFAULT_BUSINESS_ID = 'northstar-supply'

// The registry is a thin read-only view over the centralized repository. It no
// longer keeps its own hardcoded list of businesses.
export const businesses = dataRepository.businesses.getAll()

export function getBusinessById(businessId) {
  return dataRepository.businesses.getById(businessId)
}

export const defaultBusiness =
  getBusinessById(DEFAULT_BUSINESS_ID) ?? businesses[0] ?? null
