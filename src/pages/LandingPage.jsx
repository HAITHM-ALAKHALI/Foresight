import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Crosshair,
  FileSpreadsheet,
  Languages,
  Laptop,
  PlayCircle,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { DASHBOARD_PATH } from '../features/workspace/workspaceRoutes.js'
import { useLanguage } from '../i18n/useLanguage.js'

const FEATURES = [
  { id: 'pricing', icon: SlidersHorizontal },
  { id: 'baseline', icon: BarChart3 },
  { id: 'import', icon: FileSpreadsheet },
  { id: 'workspaces', icon: Building2 },
  { id: 'transparency', icon: Scale },
  { id: 'local', icon: Laptop },
]

const HOW_STEPS = ['organize', 'import', 'configure', 'run', 'review']

const PROOF_ITEMS = [
  { id: 'local', icon: Laptop },
  { id: 'bilingual', icon: Languages },
  { id: 'import', icon: FileSpreadsheet },
  { id: 'explicit', icon: PlayCircle },
]

const SCENARIO_METRICS = ['demand', 'revenue', 'profit']

function LanguageSwitcher({ language, setLanguage, t }) {
  return (
    <div
      className="language-switcher landing__language"
      role="group"
      dir="ltr"
      aria-label={t('language.label')}
    >
      <button
        className="language-switcher__button"
        type="button"
        lang="en"
        aria-pressed={language === 'en'}
        onClick={() => setLanguage('en')}
      >
        {t('language.en')}
      </button>
      <button
        className="language-switcher__button"
        type="button"
        lang="ar"
        aria-pressed={language === 'ar'}
        onClick={() => setLanguage('ar')}
      >
        {t('language.ar')}
      </button>
    </div>
  )
}

export function LandingPage() {
  const { language, setLanguage, t } = useLanguage()

  return (
    <div className="landing" data-page="landing">
      <a className="landing__skip-link" href="#landing-main">
        {t('landing.skipToContent')}
      </a>

      <header className="landing-header">
        <div className="landing-header__inner">
          <Link
            className="landing-brand"
            to="/"
            dir="ltr"
            aria-label={t('landing.brandAria')}
          >
            <span className="landing-brand__mark" aria-hidden="true">
              <Crosshair size={22} strokeWidth={2.2} />
            </span>
            <span className="landing-brand__name">{t('landing.brand')}</span>
          </Link>

          <nav className="landing-nav" aria-label={t('landing.nav.label')}>
            <a className="landing-nav__link" href="#landing-features">
              {t('landing.nav.features')}
            </a>
            <a className="landing-nav__link" href="#landing-how">
              {t('landing.nav.howItWorks')}
            </a>
          </nav>

          <div className="landing-header__actions">
            <LanguageSwitcher
              language={language}
              setLanguage={setLanguage}
              t={t}
            />
            <Link
              className="button button--primary landing-cta landing-header__cta"
              to={DASHBOARD_PATH}
            >
              {t('landing.nav.dashboard')}
              <ArrowRight
                className="directional-icon"
                size={16}
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </header>

      <main id="landing-main">
        <section className="landing-hero" aria-labelledby="landing-hero-title">
          <div className="landing-hero__inner">
            <div className="landing-hero__copy">
              <p className="landing-eyebrow">{t('landing.hero.eyebrow')}</p>
              <h1 id="landing-hero-title">{t('landing.hero.title')}</h1>
              <p className="landing-hero__description">
                {t('landing.hero.description')}
              </p>

              <div className="landing-hero__actions">
                <Link
                  className="button button--primary landing-cta"
                  to={DASHBOARD_PATH}
                >
                  {t('landing.hero.primaryCta')}
                  <ArrowRight
                    className="directional-icon"
                    size={17}
                    aria-hidden="true"
                  />
                </Link>
                <a className="button button--ghost landing-cta" href="#landing-features">
                  {t('landing.hero.secondaryCta')}
                </a>
              </div>

              <p className="landing-hero__note">
                <CheckCircle2 size={15} aria-hidden="true" />
                {t('landing.hero.note')}
              </p>
            </div>

            <div
              className="landing-preview"
              role="img"
              aria-label={t('landing.hero.visualLabel')}
            >
              <div className="landing-preview__topline">
                <span className="landing-preview__eyebrow">
                  {t('landing.hero.scenario.eyebrow')}
                </span>
                <span className="landing-preview__status">
                  <span className="landing-preview__status-dot" />
                  {t('landing.hero.scenario.status')}
                </span>
              </div>

              <div className="landing-preview__product">
                <span className="landing-preview__product-mark" aria-hidden="true">
                  <Crosshair size={18} />
                </span>
                <div>
                  <strong>{t('landing.hero.scenario.baseline')}</strong>
                  <small>{t('landing.hero.scenario.caption')}</small>
                </div>
              </div>

              <div className="landing-preview__price-flow">
                <div className="landing-preview__price">
                  <small>{t('landing.hero.scenario.currentPrice')}</small>
                  <strong>P0</strong>
                </div>
                <ArrowRight
                  className="landing-preview__arrow directional-icon"
                  size={20}
                  aria-hidden="true"
                />
                <div className="landing-preview__price landing-preview__price--proposed">
                  <small>{t('landing.hero.scenario.proposedPrice')}</small>
                  <strong>P1</strong>
                </div>
              </div>

              <div className="landing-preview__formula" dir="ltr">
                <code>{t('landing.hero.scenario.formula')}</code>
                <span>{t('landing.hero.scenario.elasticity')}</span>
              </div>

              <div className="landing-preview__metrics">
                {SCENARIO_METRICS.map((metric, index) => (
                  <div className="landing-preview__metric" key={metric}>
                    <span>{t(`landing.hero.scenario.metrics.${metric}`)}</span>
                    <span className="landing-preview__meter" aria-hidden="true">
                      <i style={{ width: `${72 - index * 14}%` }} />
                    </span>
                  </div>
                ))}
              </div>

              <div className="landing-preview__footer">
                <span className="landing-preview__pill">
                  {t('landing.hero.scenario.estimate')}
                </span>
                <span>{t('landing.hero.scenario.illustrative')}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-proof" aria-label={t('landing.proof.label')}>
          <div className="landing-proof__inner">
            {PROOF_ITEMS.map(({ id, icon: Icon }) => (
              <div className="landing-proof__item" key={id}>
                <Icon size={18} aria-hidden="true" />
                <span>{t(`landing.proof.${id}`)}</span>
              </div>
            ))}
          </div>
        </section>

        <section
          className="landing-section landing-features"
          id="landing-features"
          aria-labelledby="landing-features-title"
        >
          <div className="landing-section__heading">
            <p className="landing-eyebrow">{t('landing.features.eyebrow')}</p>
            <h2 id="landing-features-title">{t('landing.features.title')}</h2>
            <p>{t('landing.features.description')}</p>
          </div>

          <div className="landing-feature-grid">
            {FEATURES.map(({ id, icon: Icon }) => (
              <article className="landing-feature" key={id}>
                <span className="landing-feature__icon" aria-hidden="true">
                  <Icon size={21} strokeWidth={1.8} />
                </span>
                <h3>{t(`landing.features.items.${id}.title`)}</h3>
                <p>{t(`landing.features.items.${id}.description`)}</p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="landing-section landing-how"
          id="landing-how"
          aria-labelledby="landing-how-title"
        >
          <div className="landing-how__intro">
            <p className="landing-eyebrow">{t('landing.how.eyebrow')}</p>
            <h2 id="landing-how-title">{t('landing.how.title')}</h2>
            <p>{t('landing.how.description')}</p>

            <div className="landing-caveat">
              <ShieldCheck size={20} aria-hidden="true" />
              <div>
                <strong>{t('landing.how.caveat.title')}</strong>
                <p>{t('landing.how.caveat.body')}</p>
              </div>
            </div>
          </div>

          <ol className="landing-steps">
            {HOW_STEPS.map((step, index) => (
              <li className="landing-step" key={step}>
                <span className="landing-step__number" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3>{t(`landing.how.steps.${step}.title`)}</h3>
                  <p>{t(`landing.how.steps.${step}.description`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section
          className="landing-final"
          aria-labelledby="landing-final-title"
        >
          <div className="landing-final__inner">
            <div>
              <p className="landing-eyebrow landing-eyebrow--light">
                {t('landing.finalCta.eyebrow')}
              </p>
              <h2 id="landing-final-title">{t('landing.finalCta.title')}</h2>
              <p>{t('landing.finalCta.description')}</p>
            </div>
            <div className="landing-final__actions">
              <Link
                className="button button--primary landing-cta"
                to={DASHBOARD_PATH}
              >
                {t('landing.finalCta.primary')}
                <ArrowRight
                  className="directional-icon"
                  size={17}
                  aria-hidden="true"
                />
              </Link>
              <a
                className="button landing-cta landing-cta--light"
                href="#landing-features"
              >
                {t('landing.finalCta.secondary')}
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer__inner">
          <div className="landing-footer__brand">
            <Link
              className="landing-brand"
              to="/"
              dir="ltr"
              aria-label={t('landing.brandAria')}
            >
              <span className="landing-brand__mark" aria-hidden="true">
                <Crosshair size={20} strokeWidth={2.2} />
              </span>
              <span className="landing-brand__name">{t('landing.brand')}</span>
            </Link>
            <p>{t('landing.footer.tagline')}</p>
          </div>

          <nav
            className="landing-footer__nav"
            aria-label={t('landing.footer.navLabel')}
          >
            <a href="#landing-features">{t('landing.footer.features')}</a>
            <a href="#landing-how">{t('landing.footer.howItWorks')}</a>
            <Link to={DASHBOARD_PATH}>{t('landing.footer.dashboard')}</Link>
          </nav>
        </div>
        <p className="landing-footer__note">{t('landing.footer.note')}</p>
      </footer>
    </div>
  )
}
