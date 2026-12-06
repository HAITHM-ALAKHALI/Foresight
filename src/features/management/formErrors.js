const FIELD_LABEL_KEYS = {
  id: 'management.fields.id',
  businessId: 'management.fields.business',
  'name.en': 'management.fields.nameEn',
  'name.ar': 'management.fields.nameAr',
  nameEn: 'management.fields.nameEn',
  nameAr: 'management.fields.nameAr',
  baseCurrency: 'management.fields.baseCurrency',
  'profile.location.label': 'management.fields.location',
  'profile.ownerName': 'management.fields.ownerName',
  sku: 'management.fields.sku',
  'category.en': 'management.fields.categoryEn',
  'category.ar': 'management.fields.categoryAr',
  categoryEn: 'management.fields.categoryEn',
  categoryAr: 'management.fields.categoryAr',
  'price.amount': 'management.fields.price',
  price: 'management.fields.price',
  'unitCost.amount': 'management.fields.unitCost',
  unitCost: 'management.fields.unitCost',
  'suggestedPrice.amount': 'management.fields.suggestedPrice',
  suggestedPrice: 'management.fields.suggestedPrice',
  priceElasticity: 'management.fields.priceElasticity',
  productId: 'management.fields.productId',
  productSku: 'management.fields.productSku',
  productReference: 'imports.fields.productReference',
  'period.start': 'management.fields.periodStart',
  'period.end': 'management.fields.periodEnd',
  periodStart: 'management.fields.periodStart',
  periodEnd: 'management.fields.periodEnd',
  'period.granularity': 'management.fields.granularity',
  granularity: 'management.fields.granularity',
  unitsSold: 'management.fields.unitsSold',
  returnsUnits: 'management.fields.returnsUnits',
  currency: 'management.fields.currency',
}

export function groupErrorsByField(errors) {
  const grouped = {}

  for (const error of errors) {
    if (!grouped[error.field]) {
      grouped[error.field] = []
    }
    grouped[error.field].push(error)
  }

  return grouped
}

export function getFieldErrorMessages(errors, field, t) {
  const fieldErrors = errors.filter((error) => error.field === field)

  return fieldErrors.map((error) =>
    t(`management.errors.${error.code}`, {}, error.message),
  )
}

export function getFieldLabel(error, t) {
  const key = FIELD_LABEL_KEYS[error.field]

  if (key) {
    return t(key)
  }

  return error.field
}

export function describeValidationError(error, t) {
  return t(`management.errors.${error.code}`, {}, error.message)
}

/**
 * Converts a validation or store error into a message the forms can display.
 * Store errors use stable codes so the same failure reads correctly in Arabic
 * and English.
 */
export function describeStoreError(error, t) {
  if (error && Array.isArray(error.details) && error.details.length > 0) {
    return error.details
      .map((detail) => describeValidationError(detail, t))
      .join(' ')
  }

  if (
    error &&
    typeof error.code === 'string' &&
    error.code !== 'DOMAIN_VALIDATION'
  ) {
    const key = `management.errors.${error.code}`
    const translated = t(key, {}, error.message)

    if (translated && translated !== key) {
      return translated
    }
  }

  return t('management.errors.unexpected')
}

/**
 * Resolves a feedback descriptor at render time so an already-visible notice
 * follows the active language. Pages must store keys and raw errors, never
 * pre-translated text, because a string captured in state cannot change when
 * the user switches languages.
 */
export function resolveFeedbackMessage(feedback, t) {
  if (!feedback) {
    return null
  }

  if (typeof feedback.messageKey === 'string' && feedback.messageKey !== '') {
    return t(feedback.messageKey, feedback.messageParams)
  }

  if (feedback.error) {
    return describeStoreError(feedback.error, t)
  }

  return typeof feedback.message === 'string' ? feedback.message : null
}
