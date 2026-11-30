import { Crosshair } from 'lucide-react'
import { useLanguage } from '../i18n/useLanguage.js'

export function Brand() {
  const { t } = useLanguage()

  return (
    <a className="brand" href="#dashboard" dir="ltr" aria-label={t('brand.ariaLabel')}>
      <span className="brand__mark" aria-hidden="true">
        <Crosshair size={21} strokeWidth={2.2} />
      </span>
      <span className="brand__name">FORESIGHT</span>
    </a>
  )
}
