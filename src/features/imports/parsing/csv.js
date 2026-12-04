import Papa from 'papaparse'
import { buildTable } from './table.js'

const COMMON_DELIMITERS = [',', ';', '\t', '|']

function failure(code, details = {}) {
  return { ok: false, error: { code, ...details } }
}

/**
 * Parses CSV text with Papa Parse. Delimiters are detected from the common set,
 * quotes are handled by the library, and empty lines are skipped. Parse errors
 * are surfaced as warnings; they never throw into the page.
 */
export function parseCsvText(text) {
  const cleaned = String(text ?? '').replace(/^\uFEFF/, '')

  if (cleaned.trim() === '') {
    return failure('empty_file')
  }

  let result

  try {
    result = Papa.parse(cleaned, {
      header: false,
      skipEmptyLines: false,
      dynamicTyping: false,
      delimitersToGuess: COMMON_DELIMITERS,
    })
  } catch {
    return failure('csv_parse_failed')
  }

  if (!Array.isArray(result.data)) {
    return failure('csv_parse_failed')
  }

  const table = buildTable(result.data)

  if (!table.ok) {
    return table
  }

  const warnings = table.warnings.slice()

  if (Array.isArray(result.errors) && result.errors.length > 0) {
    warnings.unshift({
      code: 'malformed_rows',
      params: { count: result.errors.length },
    })
  }

  return {
    ok: true,
    format: 'csv',
    delimiter: result.meta?.delimiter ?? null,
    sheetNames: [],
    selectedSheet: null,
    headers: table.headers,
    rows: table.rows,
    headerRowNumber: table.headerRowNumber,
    columnCount: table.columnCount,
    warnings,
  }
}
