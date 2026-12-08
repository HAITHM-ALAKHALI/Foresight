import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  getDirection,
  readStoredLanguage,
  resolveLanguage,
  translate,
} from '../src/i18n/index.js'
import { ar } from '../src/i18n/translations/ar.js'
import { en } from '../src/i18n/translations/en.js'

function createStorage(initialValue) {
  const values = new Map()
  if (initialValue !== undefined) {
    values.set(LANGUAGE_STORAGE_KEY, initialValue)
  }

  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, value),
  }
}

test('defaults to English for missing, unsupported, or malformed language values', () => {
  assert.equal(DEFAULT_LANGUAGE, 'en')
  assert.equal(resolveLanguage(undefined), 'en')
  assert.equal(resolveLanguage(null), 'en')
  assert.equal(resolveLanguage(''), 'en')
  assert.equal(resolveLanguage('fr'), 'en')
  assert.equal(resolveLanguage(42), 'en')
  assert.equal(resolveLanguage(' AR '), 'ar')
  assert.equal(resolveLanguage('EN'), 'en')
})

test('maps languages to document direction', () => {
  assert.equal(getDirection('en'), 'ltr')
  assert.equal(getDirection('ar'), 'rtl')
  assert.equal(getDirection('unsupported'), 'ltr')
})

test('reads a persisted language and tolerates unavailable storage', () => {
  assert.equal(readStoredLanguage(createStorage('ar')), 'ar')
  assert.equal(readStoredLanguage(createStorage('en')), 'en')
  assert.equal(readStoredLanguage(createStorage('de')), 'en')
  assert.equal(readStoredLanguage(createStorage()), 'en')
  assert.equal(readStoredLanguage(null), 'en')

  const brokenStorage = {
    getItem() {
      throw new Error('storage blocked')
    },
  }
  assert.equal(readStoredLanguage(brokenStorage), 'en')
})

test('translates nested keys and interpolates parameters', () => {
  assert.equal(translate('en', 'nav.dashboard'), 'Dashboard')
  assert.equal(translate('ar', 'nav.dashboard'), 'لوحة التحكم')
  assert.equal(
    translate('en', 'simulator.notice', { product: 'Linen Tea Towel' }).includes(
      'Linen Tea Towel',
    ),
    true,
  )
  assert.equal(
    translate('ar', 'simulator.notice', { product: 'منشفة شاي كتانية' }).includes(
      'منشفة شاي كتانية',
    ),
    true,
  )
})

test('falls back to English and then to the key for missing translations', () => {
  assert.equal(translate('ar', 'nav.dashboard.missing'), 'nav.dashboard.missing')
  assert.equal(translate('ar', 'nav.dashboard.missing', {}, 'fallback'), 'fallback')

  const original = en.nav
  en.nav = { ...original, onlyInEnglish: 'English only' }

  try {
    assert.equal(translate('ar', 'nav.onlyInEnglish'), 'English only')
  } finally {
    en.nav = original
  }
})

test('English and Arabic dictionaries share the same key structure', () => {
  function flattenKeys(node, prefix = '') {
    return Object.entries(node).flatMap(([key, value]) => {
      const path = prefix ? `${prefix}.${key}` : key
      if (value && typeof value === 'object') {
        return flattenKeys(value, path)
      }
      return [path]
    })
  }

  const englishKeys = flattenKeys(en).sort()
  const arabicKeys = flattenKeys(ar).sort()

  assert.deepEqual(arabicKeys, englishKeys)
  assert.equal(englishKeys.length > 0, true)
})

test('documents elasticity sensitivity in both languages', () => {
  assert.match(
    translate('en', 'assumptions.items.elasticity.text'),
    /sensitive/,
  )
  assert.match(
    translate('ar', 'assumptions.items.elasticity.text'),
    /حساسية/,
  )
})

test('Arabic product labels are keyed by the untouched product ids', () => {
  assert.equal(translate('ar', 'products.tote-01.name'), ar.products['tote-01'].name)
  assert.equal(translate('ar', 'products.coffee-demo.category').length > 0, true)
})

test('elasticity validation and loss messages exist in English and Arabic', () => {
  const keys = [
    'simulator.errors.invalidElasticity',
    'simulator.lossWarning',
    'simulationPanel.elasticity.invalid',
    'management.errors.invalid_elasticity',
    'imports.errors.invalid_elasticity',
    'management.hints.elasticity',
  ]

  for (const key of keys) {
    const english = translate('en', key)
    const arabic = translate('ar', key)

    assert.notEqual(english, key, `${key} must exist in English`)
    assert.notEqual(arabic, key, `${key} must exist in Arabic`)
    assert.notEqual(arabic, english, `${key} must be translated in Arabic`)
  }
})
