import { useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  FileUp,
  RotateCcw,
  Upload,
  XCircle,
} from 'lucide-react'
import { PageShell } from '../Components/layout/PageShell.jsx'
import {
  MAX_IMPORT_BYTES,
  analyzeImport,
  buildCommitBatch,
  createEmptyMapping,
  describeMapping,
  detectMapping,
  getHeaderLabel,
  parseImportFile,
} from '../features/imports/index.js'
import {
  SelectField,
  describeStoreError,
  getFieldLabel,
} from '../features/management/index.js'
import { useWorkspace } from '../features/workspace/useWorkspace.js'
import { useLanguage } from '../i18n/useLanguage.js'

const ENTITY_OPTIONS = ['product', 'sales']
const POLICY_OPTIONS = ['skip', 'update']

function formatBytes(bytes) {
  return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MB`
}

function formatCell(value) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

  return String(value)
}

function rowStatusLabel(status, t) {
  return t(`imports.status.${status}`)
}

function warningMessage(warning, t) {
  return t(
    `imports.warnings.${warning.code}`,
    warning.params ?? {},
    warning.code,
  )
}

function errorMessage(error, t) {
  const label = error.field ? `${getFieldLabel(error, t)}: ` : ''
  return `${label}${t(
    `imports.errors.${error.code}`,
    error.params ?? {},
    error.message,
  )}`
}

function parseErrorMessage(error, t) {
  return t(
    `imports.parseErrors.${error.code}`,
    {
      maxSize: formatBytes(MAX_IMPORT_BYTES),
      sheet: error.sheet ?? '',
    },
    error.code,
  )
}

export function ImportsPage() {
  const { t, language } = useLanguage()
  const {
    activeBusiness,
    products,
    allProducts,
    recordIds,
    actions,
    canManageData,
  } = useWorkspace()
  const fileInputRef = useRef(null)
  const [entityType, setEntityType] = useState('product')
  const [selectedFile, setSelectedFile] = useState(null)
  const [parsed, setParsed] = useState(null)
  const [parseError, setParseError] = useState(null)
  const [isParsing, setIsParsing] = useState(false)
  const [mapping, setMapping] = useState(() => createEmptyMapping('product'))
  const [ambiguousHeaders, setAmbiguousHeaders] = useState([])
  const [productPolicy, setProductPolicy] = useState('skip')
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])

  const isSeedBusiness = activeBusiness?.isSyntheticDemo === true
  const canImport = Boolean(activeBusiness) && canManageData && !isSeedBusiness

  const mappingInfo = useMemo(
    () =>
      parsed ? describeMapping(parsed.headers, entityType, mapping) : null,
    [parsed, entityType, mapping],
  )

  const analysis = useMemo(() => {
    if (!parsed || !activeBusiness) {
      return null
    }

    return analyzeImport({
      entityType,
      headers: parsed.headers,
      rows: parsed.rows,
      mapping,
      business: activeBusiness,
      products,
      allProducts,
      productPolicy,
      existingProductIds: recordIds.products,
      existingSalesRecordIds: recordIds.salesRecords,
      sourceWarnings: parsed.warnings,
      now: parsed.parsedAt,
    })
  }, [
    parsed,
    activeBusiness,
    entityType,
    mapping,
    products,
    allProducts,
    productPolicy,
    recordIds.products,
    recordIds.salesRecords,
  ])

  if (!activeBusiness) {
    return null
  }

  function resetImport() {
    setSelectedFile(null)
    setParsed(null)
    setParseError(null)
    setMapping(createEmptyMapping(entityType))
    setAmbiguousHeaders([])
    setProductPolicy('skip')
    setResult(null)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function applyDetectedMapping(nextEntityType, nextParsed) {
    const detected = detectMapping(nextParsed.headers, nextEntityType)
    setMapping(detected.mapping)
    setAmbiguousHeaders(detected.ambiguousHeaders)
  }

  async function loadFile(file, sheetName) {
    setIsParsing(true)
    setParseError(null)
    setResult(null)
    setSelectedFile(file)

    const parsedResult = await parseImportFile(file, { sheetName })

    setIsParsing(false)

    if (!parsedResult.ok) {
      setParsed(null)
      setParseError(parsedResult.error)
      setMapping(createEmptyMapping(entityType))
      setAmbiguousHeaders([])
      return
    }

    const nextParsed = {
      ...parsedResult,
      fileName: file.name,
      parsedAt: new Date().toISOString(),
    }

    setParsed(nextParsed)
    applyDetectedMapping(entityType, nextParsed)
    setProductPolicy('skip')
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0]

    if (file) {
      loadFile(file, null)
    }
  }

  function handleSheetChange(sheetName) {
    if (selectedFile) {
      loadFile(selectedFile, sheetName)
    }
  }

  function handleEntityTypeChange(nextEntityType) {
    setEntityType(nextEntityType)
    setResult(null)

    if (parsed) {
      applyDetectedMapping(nextEntityType, parsed)
    } else {
      setMapping(createEmptyMapping(nextEntityType))
      setAmbiguousHeaders([])
    }
  }

  function handleMappingChange(fieldKey, rawValue) {
    const columnIndex = rawValue === '' ? null : Number(rawValue)

    setMapping((current) => {
      const next = { ...current }

      if (columnIndex !== null) {
        for (const key of Object.keys(next)) {
          if (key !== fieldKey && next[key] === columnIndex) {
            next[key] = null
          }
        }
      }

      next[fieldKey] = columnIndex
      return next
    })
  }

  function handleCommit() {
    if (!analysis || !analysis.canCommit) {
      return
    }

    const batch = buildCommitBatch(analysis)
    const actionById = new Map(
      analysis.records
        .filter((record) => record.entity)
        .map((record) => [record.entity.id, record.action]),
    )

    try {
      const committed = actions.importRecords({
        businessId: activeBusiness.id,
        products: batch.products,
        salesRecords: batch.salesRecords,
      })

      const summary = {
        fileName: parsed.fileName,
        entityType,
        at: new Date().toISOString(),
        createdProducts: committed.products.filter(
          (product) => actionById.get(product.id) === 'create',
        ).length,
        updatedProducts: committed.products.filter(
          (product) => actionById.get(product.id) === 'update',
        ).length,
        createdSalesRecords: committed.salesRecords.length,
        invalidCount: analysis.invalidCount,
        duplicateCount: analysis.duplicateCount,
        skippedCount: analysis.skippedCount,
      }

      setResult({ ok: true, summary })
      setHistory((items) => [summary, ...items].slice(0, 5))
      setSelectedFile(null)
      setParsed(null)
      setParseError(null)
      setMapping(createEmptyMapping(entityType))
      setAmbiguousHeaders([])
      setProductPolicy('skip')

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (error) {
      setResult({
        ok: false,
        message: describeStoreError(error, t),
      })
    }
  }

  function productName(productId) {
    const product = products.find((candidate) => candidate.id === productId)
    return product
      ? product.name[language] ?? product.name.en
      : productId
  }

  function rowPreview(record) {
    const entity = record.entity

    if (entity?.productId) {
      return `${productName(entity.productId)} · ${entity.period.start} → ${
        entity.period.end
      } · ${entity.unitsSold} ${t('common.units')}`
    }

    if (entity?.sku) {
      return `${entity.sku} · ${
        entity.name[language] ?? entity.name.en
      } · ${entity.price.amount} ${entity.price.currency}`
    }

    const parts = Object.entries(record.values ?? {})
      .filter(
        ([, value]) =>
          value !== null && value !== undefined && String(value).trim() !== '',
      )
      .slice(0, 3)

    return parts.length > 0
      ? parts.map(([key, value]) => `${key}: ${formatCell(value)}`).join(' · ')
      : '—'
  }

  const missingRequiredLabels =
    mappingInfo?.missingRequired
      .map((fieldKey) => {
        if (fieldKey === 'productReference') {
          return t('imports.fields.productReference')
        }

        const field = mappingInfo.fields.find(
          (candidate) => candidate.key === fieldKey,
        )
        return field ? t(field.labelKey) : fieldKey
      })
      .join(', ') ?? ''

  const pageActions = parsed ? (
    <button className="button button--ghost" type="button" onClick={resetImport}>
      <RotateCcw size={15} /> {t('imports.common.cancel')}
    </button>
  ) : null

  return (
    <PageShell
      pageId="imports"
      eyebrow={t('workspace.eyebrow')}
      title={t('pages.imports.title')}
      description={t('pages.imports.description')}
      badge={isSeedBusiness ? t('common.syntheticDemo') : undefined}
      actions={pageActions}
    >
      {isSeedBusiness && (
        <p className="page-note">{t('imports.notes.seedBusiness')}</p>
      )}

      {!isSeedBusiness && !canManageData && (
        <p className="page-note">{t('imports.notes.storageLocked')}</p>
      )}

      <section className="management-panel import-panel">
        <div className="management-panel__heading">
          <h3>{t('imports.file.title')}</h3>
          <p>{t('imports.file.description')}</p>
        </div>

        <div className="import-controls">
          <SelectField
            id="import-entity-type"
            label={t('imports.file.entityLabel')}
            value={entityType}
            onChange={handleEntityTypeChange}
            disabled={!canImport || isParsing}
            options={ENTITY_OPTIONS.map((value) => ({
              value,
              label: t(`imports.entity.${value}`),
            }))}
          />

          <div className="form-field">
            <label htmlFor="import-file">{t('imports.file.fileLabel')}</label>
            <input
              ref={fileInputRef}
              className="form-input import-file-input"
              id="import-file"
              name="import-file"
              type="file"
              accept=".csv,.xlsx"
              onChange={handleFileChange}
              disabled={!canImport || isParsing}
            />
            <p className="form-field__hint">{t('imports.file.supported')}</p>
          </div>
        </div>

        <p className="page-note">
          {t('imports.file.sizeLimit', {
            size: formatBytes(MAX_IMPORT_BYTES),
          })}
        </p>

        {isParsing && (
          <p className="import-status" role="status">
            <FileUp size={16} /> {t('imports.file.parsing')}
          </p>
        )}

        {parseError && (
          <p className="import-alert import-alert--error" role="alert">
            <AlertTriangle size={16} /> {parseErrorMessage(parseError, t)}
          </p>
        )}

        {!parsed && !isParsing && !parseError && canImport && (
          <div className="import-empty">
            <FileSpreadsheet size={22} strokeWidth={1.6} aria-hidden="true" />
            <p>{t('imports.file.empty')}</p>
          </div>
        )}
      </section>

      {parsed && (
        <>
          {parsed.sheetNames.length > 0 && (
            <section className="management-panel">
              <div className="management-panel__heading">
                <h3>{t('imports.sheet.title')}</h3>
                <p>{t('imports.sheet.description')}</p>
              </div>
              <SelectField
                id="import-sheet"
                label={t('imports.sheet.label')}
                value={parsed.selectedSheet ?? ''}
                onChange={handleSheetChange}
                disabled={isParsing || parsed.sheetNames.length === 1}
                options={parsed.sheetNames.map((sheetName) => ({
                  value: sheetName,
                  label: sheetName,
                }))}
              />
            </section>
          )}

          <section className="management-panel">
            <div className="management-panel__heading">
              <h3>{t('imports.mapping.title')}</h3>
              <p>{t('imports.mapping.description')}</p>
            </div>

            <p className="page-note">
              {t('imports.mapping.detectedHeaders', {
                count: parsed.headers.length,
                row: parsed.headerRowNumber,
              })}
            </p>

            {ambiguousHeaders.length > 0 && (
              <p className="import-alert import-alert--warning" role="status">
                <AlertTriangle size={16} />{' '}
                {t('imports.mapping.ambiguous', {
                  headers: ambiguousHeaders.join(', '),
                })}
              </p>
            )}

            {mappingInfo.missingRequired.length > 0 && (
              <p className="import-alert import-alert--error" role="alert">
                <XCircle size={16} />{' '}
                {t('imports.mapping.missingRequired', {
                  fields: missingRequiredLabels,
                })}
              </p>
            )}

            <div className="import-table-wrap">
              <table className="import-table">
                <thead>
                  <tr>
                    <th scope="col">{t('imports.mapping.destination')}</th>
                    <th scope="col">{t('imports.mapping.source')}</th>
                    <th scope="col">{t('imports.mapping.sample')}</th>
                  </tr>
                </thead>
                <tbody>
                  {mappingInfo.fieldRows.map(({ field, columnIndex }) => {
                    const sample =
                      columnIndex !== null && parsed.rows.length > 0
                        ? parsed.rows[0].cells[columnIndex]
                        : null

                    return (
                      <tr key={field.key}>
                        <th scope="row">
                          <span>{t(field.labelKey)}</span>
                          {field.required && (
                            <span className="import-required">
                              {t('imports.mapping.required')}
                            </span>
                          )}
                        </th>
                        <td>
                          <select
                            className="form-input form-select"
                            aria-label={t('imports.mapping.sourceFor', {
                              field: t(field.labelKey),
                            })}
                            value={columnIndex === null ? '' : columnIndex}
                            onChange={(event) =>
                              handleMappingChange(
                                field.key,
                                event.target.value,
                              )
                            }
                          >
                            <option value="">
                              {t('imports.mapping.notMapped')}
                            </option>
                            {parsed.headers.map((header, headerIndex) => {
                              const usedByAnotherField =
                                mappingInfo.usedColumns.has(headerIndex) &&
                                columnIndex !== headerIndex

                              return (
                                <option
                                  key={`${header}-${headerIndex}`}
                                  value={headerIndex}
                                  disabled={usedByAnotherField}
                                >
                                  {getHeaderLabel(parsed.headers, headerIndex)}
                                </option>
                              )
                            })}
                          </select>
                        </td>
                        <td className="import-table__sample">
                          {formatCell(sample)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="import-unmapped">
              <strong>
                {t('imports.mapping.unmappedTitle', {
                  count: mappingInfo.unmappedColumnIndexes.length,
                })}
              </strong>
              {mappingInfo.unmappedColumnIndexes.length > 0 ? (
                <>
                  <ul>
                    {mappingInfo.unmappedColumnIndexes.map((columnIndex) => (
                      <li key={columnIndex}>
                        {getHeaderLabel(parsed.headers, columnIndex)}
                      </li>
                    ))}
                  </ul>
                  <p>{t('imports.mapping.unmappedNote')}</p>
                </>
              ) : (
                <p>{t('imports.mapping.allMapped')}</p>
              )}
            </div>
          </section>

          <section className="management-panel">
            <div className="management-panel__heading">
              <h3>{t('imports.preview.title')}</h3>
              <p>{t('imports.preview.description')}</p>
            </div>

            <dl className="import-summary-grid">
              <div>
                <dt>{t('imports.preview.total')}</dt>
                <dd>{analysis.totalRows}</dd>
              </div>
              <div>
                <dt>{t('imports.preview.valid')}</dt>
                <dd>{analysis.validCount}</dd>
              </div>
              <div>
                <dt>{t('imports.preview.invalid')}</dt>
                <dd>{analysis.invalidCount}</dd>
              </div>
              <div>
                <dt>{t('imports.preview.duplicate')}</dt>
                <dd>{analysis.duplicateCount}</dd>
              </div>
            </dl>

            {analysis.warnings.length > 0 && (
              <ul className="import-warning-list">
                {analysis.warnings.map((warning, index) => (
                  <li key={`${warning.code}-${index}`}>
                    <AlertTriangle size={14} />
                    {warningMessage(warning, t)}
                  </li>
                ))}
              </ul>
            )}

            {analysis.records.length === 0 ? (
              <p className="page-note">{t('imports.preview.noRows')}</p>
            ) : (
              <div className="import-table-wrap">
                <table className="import-table import-table--rows">
                  <thead>
                    <tr>
                      <th scope="col">{t('imports.preview.row')}</th>
                      <th scope="col">{t('imports.preview.status')}</th>
                      <th scope="col">{t('imports.preview.record')}</th>
                      <th scope="col">{t('imports.preview.issues')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.records.map((record) => (
                      <tr
                        className={`import-row import-row--${record.status}`}
                        key={record.rowNumber}
                      >
                        <td>{record.rowNumber}</td>
                        <td>
                          <span
                            className={`import-status-badge import-status-badge--${record.status}`}
                          >
                            {rowStatusLabel(record.status, t)}
                          </span>
                          {record.action === 'update' && (
                            <span className="import-status-badge import-status-badge--update">
                              {t('imports.status.update')}
                            </span>
                          )}
                        </td>
                        <td>{rowPreview(record)}</td>
                        <td>
                          {record.errors.length === 0 &&
                          record.warnings.length === 0 ? (
                            <span className="import-ok">
                              <CheckCircle2 size={13} />{' '}
                              {t('imports.preview.ready')}
                            </span>
                          ) : (
                            <ul className="import-issue-list">
                              {record.errors.map((error, index) => (
                                <li key={`error-${index}`}>
                                  {errorMessage(error, t)}
                                </li>
                              ))}
                              {record.warnings.map((warning, index) => (
                                <li
                                  className="import-issue-list__warning"
                                  key={`warning-${index}`}
                                >
                                  {warningMessage(warning, t)}
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="management-panel">
            <div className="management-panel__heading">
              <h3>{t('imports.review.title')}</h3>
              <p>{t('imports.review.description')}</p>
            </div>

            {entityType === 'product' && (
              <div className="import-policy">
                <SelectField
                  id="import-product-policy"
                  label={t('imports.policy.label')}
                  value={productPolicy}
                  onChange={setProductPolicy}
                  options={POLICY_OPTIONS.map((value) => ({
                    value,
                    label: t(`imports.policy.${value}`),
                  }))}
                />
                <p
                  className={`import-policy-note import-policy-note--${productPolicy}`}
                >
                  {productPolicy === 'update'
                    ? t('imports.policy.updateConsequence')
                    : t('imports.policy.skipConsequence')}
                </p>
              </div>
            )}

            <dl className="import-review-grid">
              <div>
                <dt>{t('imports.review.willCreate')}</dt>
                <dd>{analysis.createCount}</dd>
              </div>
              <div>
                <dt>{t('imports.review.willUpdate')}</dt>
                <dd>{analysis.updateCount}</dd>
              </div>
              <div>
                <dt>{t('imports.review.willSkip')}</dt>
                <dd>{analysis.skippedCount}</dd>
              </div>
            </dl>

            {!analysis.canCommit && (
              <p className="import-alert import-alert--warning" role="status">
                <AlertTriangle size={16} /> {t('imports.review.nothingToCommit')}
              </p>
            )}

            <div className="form-actions">
              <button
                className="button button--ghost"
                type="button"
                onClick={resetImport}
              >
                {t('imports.common.cancel')}
              </button>
              <button
                className="button button--primary"
                type="button"
                disabled={!analysis.canCommit}
                onClick={handleCommit}
              >
                <Upload size={15} />{' '}
                {t('imports.review.commit', { count: analysis.validCount })}
              </button>
            </div>
          </section>
        </>
      )}

      {result && (
        <section
          className={`management-panel import-result${
            result.ok ? '' : ' import-result--error'
          }`}
          role={result.ok ? 'status' : 'alert'}
        >
          <div className="management-panel__heading">
            <h3>
              {result.ok
                ? t('imports.result.title')
                : t('imports.result.failedTitle')}
            </h3>
          </div>

          {result.ok ? (
            <>
              <p>
                {t('imports.result.summary', {
                  file: result.summary.fileName,
                  created:
                    result.summary.createdProducts +
                    result.summary.createdSalesRecords,
                  updated: result.summary.updatedProducts,
                  skipped: result.summary.skippedCount,
                })}
              </p>
              <dl className="import-result-grid">
                <div>
                  <dt>{t('imports.result.createdProducts')}</dt>
                  <dd>{result.summary.createdProducts}</dd>
                </div>
                <div>
                  <dt>{t('imports.result.updatedProducts')}</dt>
                  <dd>{result.summary.updatedProducts}</dd>
                </div>
                <div>
                  <dt>{t('imports.result.createdSales')}</dt>
                  <dd>{result.summary.createdSalesRecords}</dd>
                </div>
                <div>
                  <dt>{t('imports.result.skipped')}</dt>
                  <dd>{result.summary.skippedCount}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="import-alert import-alert--error">{result.message}</p>
          )}
        </section>
      )}

      {history.length > 0 && (
        <section className="management-panel">
          <div className="management-panel__heading">
            <h3>{t('imports.history.title')}</h3>
            <p>{t('imports.history.description')}</p>
          </div>
          <ul className="import-history">
            {history.map((entry, index) => (
              <li key={`${entry.at}-${index}`}>
                <strong>{entry.fileName}</strong>
                <span>
                  {t(`imports.entity.${entry.entityType}`)} ·{' '}
                  {new Date(entry.at).toLocaleString(
                    language === 'ar' ? 'ar' : 'en',
                  )}
                </span>
                <span>
                  {t('imports.history.counts', {
                    created:
                      entry.createdProducts + entry.createdSalesRecords,
                    updated: entry.updatedProducts,
                    skipped: entry.skippedCount,
                  })}
                </span>
              </li>
            ))}
          </ul>
          <p className="page-note">{t('imports.history.note')}</p>
        </section>
      )}
    </PageShell>
  )
}
