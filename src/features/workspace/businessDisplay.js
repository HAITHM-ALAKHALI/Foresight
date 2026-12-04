/**
 * Demo records carry localized names in the domain model, but location labels
 * and owner names are plain strings. Per-business display keys keep those fields
 * translated without duplicating business records in React state.
 */
export function localizeBusinessProfile(business, t) {
  if (!business) {
    return { location: '', ownerName: '' }
  }

  return {
    location: t(
      `businessDisplay.${business.id}.location`,
      {},
      business.profile?.location?.label ?? '',
    ),
    ownerName: t(
      `businessDisplay.${business.id}.ownerName`,
      {},
      business.profile?.ownerName ?? '',
    ),
  }
}
