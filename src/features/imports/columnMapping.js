import {
  getEntityFields,
  getRequiredGroups,
  normalizeHeader,
} from './fields.js'

function asColumnIndex(value) {
  if (Number.isInteger(value) && value >= 0) {
    return value
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : null
  }

  return null
}

export function createEmptyMapping(entityType) {
  const mapping = {}

  for (const field of getEntityFields(entityType)) {
    mapping[field.key] = null
  }

  return mapping
}

/**
 * Suggests a mapping only for exact normalized header aliases. Ambiguous
 * headers are reported and left unmapped.
 */
export function detectMapping(headers, entityType) {
  const fields = getEntityFields(entityType)
  const mapping = createEmptyMapping(entityType)
  const usedColumns = new Set()
  const ambiguousHeaders = []
  const aliasesByField = fields.map((field) => ({
    field,
    aliases: new Set(field.aliases.map(normalizeHeader)),
  }))

  for (const [columnIndex, header] of headers.entries()) {
    const normalized = normalizeHeader(header)
    const matches = aliasesByField.filter(({ aliases }) =>
      aliases.has(normalized),
    )

    if (matches.length > 1) {
      ambiguousHeaders.push(header)
      continue
    }

    if (matches.length === 1) {
      const { field } = matches[0]

      if (mapping[field.key] === null && !usedColumns.has(columnIndex)) {
        mapping[field.key] = columnIndex
        usedColumns.add(columnIndex)
      }
    }
  }

  return { mapping, ambiguousHeaders }
}

export function describeMapping(headers, entityType, mapping) {
  const fields = getEntityFields(entityType)
  const normalizedMapping = {}
  const usedColumns = new Set()
  const duplicateSourceIndexes = []

  for (const field of fields) {
    const columnIndex = asColumnIndex(mapping?.[field.key])
    normalizedMapping[field.key] = columnIndex

    if (columnIndex === null || columnIndex >= headers.length) {
      continue
    }

    if (usedColumns.has(columnIndex)) {
      duplicateSourceIndexes.push(columnIndex)
    } else {
      usedColumns.add(columnIndex)
    }
  }

  const fieldRows = fields.map((field) => ({
    field,
    columnIndex: normalizedMapping[field.key],
    sourceHeader:
      normalizedMapping[field.key] === null
        ? null
        : headers[normalizedMapping[field.key]] ?? null,
  }))

  const missingRequired = []

  for (const field of fields) {
    if (field.required && normalizedMapping[field.key] === null) {
      missingRequired.push(field.key)
    }
  }

  for (const group of getRequiredGroups(entityType)) {
    const hasValue = group.fieldKeys.some(
      (fieldKey) => normalizedMapping[fieldKey] !== null,
    )

    if (!hasValue) {
      missingRequired.push(group.key)
    }
  }

  const unmappedColumnIndexes = headers
    .map((_, index) => index)
    .filter((index) => !usedColumns.has(index))

  return {
    fields,
    fieldRows,
    mapping: normalizedMapping,
    usedColumns,
    duplicateSourceIndexes,
    missingRequired,
    unmappedColumnIndexes,
    mappedCount: usedColumns.size,
    isComplete:
      missingRequired.length === 0 && duplicateSourceIndexes.length === 0,
  }
}

export function getMappedValue(row, mapping, fieldKey) {
  const columnIndex = asColumnIndex(mapping?.[fieldKey])

  if (columnIndex === null) {
    return null
  }

  return row.cells[columnIndex] ?? ''
}

export function getHeaderLabel(headers, columnIndex) {
  if (
    Number.isInteger(columnIndex) &&
    columnIndex >= 0 &&
    columnIndex < headers.length
  ) {
    return headers[columnIndex]
  }

  return null
}
