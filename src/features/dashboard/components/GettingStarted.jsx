import {
  ArrowRight,
  Compass,
} from 'lucide-react'
import { useLanguage } from '../../../i18n/useLanguage.js'

export function GettingStarted({ onExplore, onOpenSimulator }) {
  const { t } = useLanguage()

  return (
    <section className="getting-started" aria-labelledby="getting-started-heading">
      <div className="getting-started__main">
        <span className="getting-started__icon"><Compass size={20} /></span>
        <div>
          <div className="eyebrow">{t('gettingStarted.eyebrow')}</div>
          <h2 id="getting-started-heading">{t('gettingStarted.title')}</h2>
          <p>
            {t('gettingStarted.description')}
          </p>
          <div className="getting-started__actions">
            {onOpenSimulator && (
              <button
                className="button button--primary getting-started__cta"
                type="button"
                onClick={onOpenSimulator}
              >
                {t('gettingStarted.openSimulator')} <ArrowRight className="directional-icon" size={16} />
              </button>
            )}
            <button
              className="button button--ghost getting-started__cta"
              type="button"
              onClick={onExplore}
            >
              {t('gettingStarted.reviewCatalog')} <ArrowRight className="directional-icon" size={16} />
            </button>
          </div>
        </div>
      </div>
      <div className="getting-started__steps" aria-label={t('gettingStarted.stepsAria')}>
        <div className="step step--current">
          <span className="step__number">01</span>
          <div><strong>{t('gettingStarted.steps.numbers.title')}</strong><small>{t('gettingStarted.steps.numbers.subtitle')}</small></div>
          <span className="step__check">✓</span>
        </div>
        <span className="step-connector" />
        <div className="step step--current">
          <span className="step__number">02</span>
          <div><strong>{t('gettingStarted.steps.change.title')}</strong><small>{t('gettingStarted.steps.change.subtitle')}</small></div>
          <span className="step__check">✓</span>
        </div>
      </div>
    </section>
  )
}
