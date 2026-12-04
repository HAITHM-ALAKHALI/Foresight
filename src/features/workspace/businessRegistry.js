import { adaptLegacyBusiness } from '../../data/adapters/index.js'
import { store } from '../../data/store.js'

// Phase 2 deliberately exposes only the business records that already exist.
// The legacy store is adapted once at module load so React state never has to
// hold a second copy of the same business record.
export const defaultBusiness = adaptLegacyBusiness(store)

export const businesses = Object.freeze([defaultBusiness])

const businessesById = new Map(
  businesses.map((business) => [business.id, business]),
)

export function getBusinessById(businessId) {
  if (typeof businessId !== 'string') {
    return null
  }

  return businessesById.get(businessId) ?? null
}
