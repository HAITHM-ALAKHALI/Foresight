import { DOMAIN_SCHEMA_VERSION } from '../../domain/constants.js'
import { assertBusiness } from '../../domain/entities/business.js'
import {
  LEGACY_DATA_TIMESTAMP,
  assertLegacyRecord,
  legacyLocalizedText,
} from './legacySupport.js'

export function adaptLegacyBusiness(store) {
  assertLegacyRecord(store, 'Legacy store')

  const business = {
    id: store.id,
    slug: store.id,
    name: legacyLocalizedText('store.name', store.name),
    type: 'retail',
    status: 'active',
    baseCurrency: store.currency,
    defaultLocale: 'en',
    // The legacy location is Portland, Oregon.
    timezone: 'America/Los_Angeles',
    profile: {
      legalName: store.name,
      location: {
        label: store.location,
      },
      ownerName:
        store.owner && typeof store.owner.name === 'string'
          ? store.owner.name
          : undefined,
    },
    settings: {
      fiscalYearStartMonth: 1,
      defaultSalesGranularity: 'month',
    },
    createdAt: LEGACY_DATA_TIMESTAMP,
    updatedAt: LEGACY_DATA_TIMESTAMP,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  }

  assertBusiness(business)
  return business
}
