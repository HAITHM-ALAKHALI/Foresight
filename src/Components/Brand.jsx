import { Crosshair } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../i18n/useLanguage.js'

export function Brand({ to = '/' }) {
  const { t } = useLanguage()

  return (
    <Link className="brand" to={to} dir="ltr" aria-label={t('brand.ariaLabel')}>
      <span className="brand__mark" aria-hidden="true">
        <Crosshair size={21} strokeWidth={2.2} />
      </span>
      <span className="brand__name">FORESIGHT</span>
    </Link>
  )
}
