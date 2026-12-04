import readXlsxFile from 'read-excel-file/browser'
import { buildTable } from './table.js'

function failure(code, details = {}) {
  return { ok: false, error: { code, ...details } }
}

/**
 * Reads an `.xlsx` workbook entirely in the browser. No file is uploaded, and
 * formulas or macros are never executed: the reader only returns cached cell
 * values. Worksheet selection is exposed so the caller can re-read a different
 * sheet without changing the source file.
 */
export async function parseExcelBuffer(buffer, { sheetName } = {}) {
  let sheets

  try {
    sheets = await readXlsxFile(buffer)
  } catch {
    return failure('excel_parse_failed')
  }

  if (!Array.isArray(sheets) || sheets.length === 0) {
    return failure('empty_workbook')
  }

  const sheetNames = sheets.map((sheet) => sheet.sheet)
  const selected =
    typeof sheetName === 'string' && sheetName !== ''
      ? sheets.find((sheet) => sheet.sheet === sheetName)
      : sheets[0]

  if (!selected) {
    return failure('sheet_not_found', { sheetNames })
  }

  const table = buildTable(selected.data)

  if (!table.ok) {
    return {
      ok: false,
      error: { ...table.error, sheetNames },
    }
  }

  return {
    ok: true,
    format: 'xlsx',
    delimiter: null,
    sheetNames,
    selectedSheet: selected.sheet,
    headers: table.headers,
    rows: table.rows,
    headerRowNumber: table.headerRowNumber,
    columnCount: table.columnCount,
    warnings: table.warnings,
  }
}
