import { ar } from './translations/ar.js'
import { en } from './translations/en.js'

export const DEFAULT_LANGUAGE = 'en'
export const SUPPORTED_LANGUAGES = ['en', 'ar']
export const LANGUAGE_STORAGE_KEY = 'foresight.language'
export const dictionaries = { en, ar }

export function resolveLanguage(value) {
  if (typeof value !== 'string') {
    return DEFAULT_LANGUAGE
  }

  const normalized = value.trim().toLowerCase()
  return SUPPORTED_LANGUAGES.includes(normalized) ? normalized : DEFAULT_LANGUAGE
}

export function getDirection(language) {
  return resolveLanguage(language) === 'ar' ? 'rtl' : 'ltr'
}

/**
 * Reads the persisted language, tolerating unavailable or corrupted storage.
 * Accepts an explicit storage object so it can be tested without a DOM.
 */
export function readStoredLanguage(storage) {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : null)

  if (!target) {
    return DEFAULT_LANGUAGE
  }

  try {
    return resolveLanguage(target.getItem(LANGUAGE_STORAGE_KEY))
  } catch {
    return DEFAULT_LANGUAGE
  }
}

function lookup(dictionary, key) {
  return key
    .split('.')
    .reduce(
      (node, part) => (node && typeof node === 'object' ? node[part] : undefined),
      dictionary,
    )
}

function interpolate(template, params) {
  return template.replace(/\{(\w+)\}/g, (match, token) =>
    params && params[token] !== undefined ? String(params[token]) : match,
  )
}

/**
 * Resolves a dotted key for the given language, falling back to English and
 * finally to the provided fallback string (or the key itself).
 */
export function translate(language, key, params = {}, fallback) {
  const resolvedLanguage = resolveLanguage(language)
  const localized = lookup(dictionaries[resolvedLanguage], key)

  if (typeof localized === 'string') {
    return interpolate(localized, params)
  }

  const english = lookup(dictionaries[DEFAULT_LANGUAGE], key)
  if (typeof english === 'string') {
    return interpolate(english, params)
  }

  return fallback ?? key
}
