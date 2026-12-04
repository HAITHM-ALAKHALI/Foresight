import { isKnownImportHeader } from '../fields.js'

export function cellToText(value) {
  if (value === null || value === undefined) {
    return ''
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      return ''
    }

    const year = value.getUTCFullYear()
    const month = String(value.getUTCMonth() + 1).padStart(2, '0')
    const day = String(value.getUTCDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  if (typeof value === 'string') {
    return value.replace(/^\uFEFF/, '').trim()
  }

  return value
}

export function normalizeCell(value) {
  if (value === null || value === undefined) {
    return ''
  }

  if (value instanceof Date) {
    return cellToText(value)
  }

  if (typeof value === 'string') {
    return value.replace(/^\uFEFF/, '').trim()
  }

  return value
}

export function isRowEmpty(row) {
  return !Array.isArray(row) || row.every((cell) => cellToText(cell) === '')
}

function trimTrailingEmptyCells(row) {
  let last = row.length - 1

  while (last >= 0 && cellToText(row[last]) === '') {
    last -= 1
  }

  return row.slice(0, last + 1)
}

function findHeaderRow(rawRows) {
  const firstNonEmpty = rawRows.findIndex((row) => !isRowEmpty(row))
  const limit = Math.min(rawRows.length, Math.max(firstNonEmpty + 10, 1))
  let bestIndex = -1
  let bestScore = 0

  for (let index = Math.max(firstNonEmpty, 0); index < limit; index += 1) {
    const row = rawRows[index]

    if (isRowEmpty(row)) {
      continue
    }

    const score = row.filter((cell) => isKnownImportHeader(cell)).length

    if (score > bestScore) {
      bestScore = score
      bestIndex = index
    }
  }

  if (bestIndex !== -1 && bestScore > 0) {
    return { index: bestIndex, recognized: true, firstNonEmpty }
  }

  return {
    index: firstNonEmpty >= 0 ? firstNonEmpty : 0,
    recognized: false,
    firstNonEmpty,
  }
}

function toHeaderLabel(value, index) {
  const text = String(cellToText(value)).trim()
  return text === '' ? `Column ${index + 1}` : text
}

function countRaggedRows(rawRows, headerIndex, columnCount) {
  let count = 0

  for (let index = headerIndex + 1; index < rawRows.length; index += 1) {
    const row = rawRows[index]

    if (isRowEmpty(row)) {
      continue
    }

    if (trimTrailingEmptyCells(row).length > columnCount) {
      count += 1
    }
  }

  return count
}

/**
 * Turns raw grid rows into a header row plus data rows. The first recognizable
 * header row within the first ten non-empty rows wins; if none is recognized,
 * the first non-empty row is still treated as a header so the user can map it.
 */
export function buildTable(rawRows) {
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return {
      ok: false,
      error: { code: 'empty_file' },
    }
  }

  const normalizedRows = rawRows.map((row) =>
    Array.isArray(row) ? row.map(normalizeCell) : [],
  )
  const { index: headerIndex, recognized, firstNonEmpty } =
    findHeaderRow(normalizedRows)

  if (firstNonEmpty < 0) {
    return {
      ok: false,
      error: { code: 'empty_file' },
    }
  }

  const headerRow = trimTrailingEmptyCells(normalizedRows[headerIndex])
  let columnCount = headerRow.length

  for (let index = headerIndex + 1; index < normalizedRows.length; index += 1) {
    columnCount = Math.max(
      columnCount,
      trimTrailingEmptyCells(normalizedRows[index]).length,
    )
  }

  const headers = []

  for (let index = 0; index < columnCount; index += 1) {
    headers.push(toHeaderLabel(headerRow[index], index))
  }

  const warnings = []
  const seenHeaderKeys = new Map()

  for (const [index, header] of headers.entries()) {
    const key = String(header).toLowerCase().trim()
    const firstIndex = seenHeaderKeys.get(key)

    if (firstIndex !== undefined) {
      warnings.push({
        code: 'duplicate_headers',
        params: { header, columns: `${firstIndex + 1}, ${index + 1}` },
      })
    } else {
      seenHeaderKeys.set(key, index)
    }
  }

  if (!recognized) {
    warnings.push({ code: 'unrecognized_headers' })
  }

  if (headerIndex > firstNonEmpty) {
    warnings.push({
      code: 'skipped_rows',
      params: { count: headerIndex - firstNonEmpty },
    })
  }

  const raggedCount = countRaggedRows(
    normalizedRows,
    headerIndex,
    columnCount,
  )

  if (raggedCount > 0) {
    warnings.push({ code: 'ragged_rows', params: { count: raggedCount } })
  }

  const rows = []
  let emptyRowCount = 0

  for (
    let index = headerIndex + 1;
    index < normalizedRows.length;
    index += 1
  ) {
    const rawRow = normalizedRows[index]

    if (isRowEmpty(rawRow)) {
      emptyRowCount += 1
      continue
    }

    const cells = []

    for (let column = 0; column < columnCount; column += 1) {
      cells.push(normalizeCell(rawRow[column]))
    }

    rows.push({ rowNumber: index + 1, cells })
  }

  if (emptyRowCount > 0) {
    warnings.push({
      code: 'empty_rows_skipped',
      params: { count: emptyRowCount },
    })
  }

  if (rows.length === 0) {
    warnings.push({ code: 'no_data_rows' })
  }

  return {
    ok: true,
    headers,
    rows,
    headerRowNumber: headerIndex + 1,
    columnCount,
    warnings,
  }
}
