import { parseCsvText } from './csv.js'
import { parseExcelBuffer } from './excel.js'

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024
export const SUPPORTED_IMPORT_EXTENSIONS = Object.freeze(['.csv', '.xlsx'])

export { MAX_IMPORT_BYTES as MAX_IMPORT_FILE_BYTES }

function failure(code, details = {}) {
  return { ok: false, error: { code, ...details } }
}

export function getImportFormat(fileName) {
  const name = String(fileName ?? '')
  const dotIndex = name.lastIndexOf('.')

  if (dotIndex === -1) {
    return null
  }

  const extension = name.slice(dotIndex).toLowerCase()

  if (extension === '.csv') {
    return 'csv'
  }

  if (extension === '.xlsx') {
    return 'xlsx'
  }

  if (extension === '.xls') {
    return 'xls'
  }

  return null
}

function textByteLength(text) {
  if (typeof TextEncoder === 'undefined') {
    return text.length
  }

  return new TextEncoder().encode(text).byteLength
}

async function readCsvText(file) {
  if (typeof file === 'string') {
    return file
  }

  if (file && typeof file.text === 'function') {
    return file.text()
  }

  if (file && typeof file.textValue === 'string') {
    return file.textValue
  }

  if (file instanceof ArrayBuffer || ArrayBuffer.isView(file)) {
    const bytes =
      file instanceof ArrayBuffer
        ? new Uint8Array(file)
        : new Uint8Array(file.buffer, file.byteOffset, file.byteLength)
    return new TextDecoder('utf-8').decode(bytes)
  }

  return null
}

async function readExcelBuffer(file) {
  if (file instanceof ArrayBuffer) {
    return file
  }

  if (ArrayBuffer.isView(file)) {
    return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)
  }

  if (file && typeof file.arrayBuffer === 'function') {
    return file.arrayBuffer()
  }

  return null
}

/**
 * Parses a browser File/Blob (or an ArrayBuffer/string in tests) without ever
 * uploading it. Every failure is returned as a structured result so the UI can
 * show a parsing error instead of crashing.
 */
export async function parseImportFile(file, options = {}) {
  const maxBytes = options.maxBytes ?? MAX_IMPORT_BYTES
  const name = typeof file?.name === 'string' ? file.name : ''
  const format = getImportFormat(name)

  if (format === 'xls') {
    return failure('unsupported_xls')
  }

  if (!format) {
    return failure('unsupported_file')
  }

  const declaredSize =
    file && typeof file.size === 'number' ? file.size : null

  if (declaredSize !== null && declaredSize > maxBytes) {
    return failure('file_too_large', { maxBytes })
  }

  try {
    if (format === 'csv') {
      const text = await readCsvText(file)

      if (text === null) {
        return failure('read_failed')
      }

      if (textByteLength(text) > maxBytes) {
        return failure('file_too_large', { maxBytes })
      }

      return parseCsvText(text)
    }

    const buffer = await readExcelBuffer(file)

    if (!buffer) {
      return failure('read_failed')
    }

    if (buffer.byteLength > maxBytes) {
      return failure('file_too_large', { maxBytes })
    }

    return await parseExcelBuffer(buffer, {
      sheetName: options.sheetName,
    })
  } catch {
    return failure('read_failed')
  }
}
