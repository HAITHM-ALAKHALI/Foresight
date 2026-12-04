import { useCallback, useEffect, useMemo, useState } from 'react'
import { LanguageContext } from './languageContext.js'
import {
  LANGUAGE_STORAGE_KEY,
  getDirection,
  readStoredLanguage,
  resolveLanguage,
  translate,
} from './index.js'

export function LanguageProvider({ children, initialLanguage }) {
  const [language, setLanguageState] = useState(() =>
    initialLanguage === undefined
      ? readStoredLanguage()
      : resolveLanguage(initialLanguage),
  )
  const direction = getDirection(language)

  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = direction
    document.title = translate(language, 'meta.title')

    const description = document.querySelector('meta[name="description"]')
    if (description) {
      description.setAttribute('content', translate(language, 'meta.description'))
    }

    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
    } catch {
      // Storage can be unavailable (private mode); the app still works.
    }
  }, [language, direction])

  const setLanguage = useCallback((nextLanguage) => {
    setLanguageState(resolveLanguage(nextLanguage))
  }, [])

  const t = useCallback(
    (key, params, fallback) => translate(language, key, params, fallback),
    [language],
  )

  const productText = useCallback(
    (product, field) =>
      translate(language, `products.${product.id}.${field}`, {}, product[field]),
    [language],
  )

  const value = useMemo(
    () => ({
      language,
      direction,
      isRTL: direction === 'rtl',
      setLanguage,
      t,
      productText,
    }),
    [language, direction, setLanguage, t, productText],
  )

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  )
}
