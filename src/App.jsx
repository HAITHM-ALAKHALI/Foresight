import { useState } from 'react'
import { X } from 'lucide-react'
import { Sidebar } from './Components/layout/Sidebar'
import { TopBar } from './Components/layout/TopBar'
import { demonstrationScenario, products } from './data/products'
import { store } from './data/store'
import { GettingStarted } from './features/dashboard/components/GettingStarted'
import { MetricCard } from './features/dashboard/components/MetricCard'
import { ProductDetailModal } from './features/dashboard/components/ProductDetailModal'
import { ProductTable } from './features/dashboard/components/ProductTable'
import { calculateDashboardMetrics } from './features/dashboard/domain/calculateDashboardMetrics'
import { PricingSimulator } from './features/simulation/components/PricingSimulator'
import { useLanguage } from './i18n/useLanguage.js'
import { formatCurrency } from './utils/formatCurrency'

const dashboardMetrics = calculateDashboardMetrics(products)
const defaultSimulatedProduct = products[0]

function getDefaultProposedPrice(product) {
  return String(product.suggestedPrice ?? product.price)
}

function App() {
  const { t } = useLanguage()
  const [activeSection, setActiveSection] = useState('dashboard')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [simulatedProduct, setSimulatedProduct] = useState(defaultSimulatedProduct)
  const [proposedPriceInput, setProposedPriceInput] = useState(() =>
    getDefaultProposedPrice(defaultSimulatedProduct),
  )
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [noticeKey, setNoticeKey] = useState('')

  function navigateTo(section) {
    setActiveSection(section)
    setIsSidebarOpen(false)
    setNoticeKey('')
    document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function exploreProducts() {
    setActiveSection('products')
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleSelectProductForSimulation(product, { scrollToSimulator = false } = {}) {
    setSimulatedProduct(product)
    setProposedPriceInput(getDefaultProposedPrice(product))
    if (scrollToSimulator) {
      setActiveSection('scenarios')
      setSelectedProduct(null)
      document.getElementById('scenarios')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeSection={activeSection}
        isOpen={isSidebarOpen}
        onNavigate={navigateTo}
        onSettings={() => setNoticeKey('settingsNotice')}
        onToggle={() => setIsSidebarOpen((open) => !open)}
      />

      <main className="workspace" id="dashboard">
        <TopBar store={store} />
        <div className="dashboard-content">
          {noticeKey && (
            <div className="notice" role="status">
              <span>{t(noticeKey)}</span>
              <button type="button" aria-label={t('common.dismiss')} onClick={() => setNoticeKey('')}>
                <X size={16} />
              </button>
            </div>
          )}
          <div className="welcome-row">
            <div>
              <h2>
                {t('dashboard.greeting', {
                  name: t('store.ownerFirstName', {}, store.owner.name.split(' ')[0]),
                })}
              </h2>
              <p>{t('dashboard.subtitle')} <span className="demo-label">{t('common.demoData')}</span></p>
            </div>
            <div className="period-label"><span className="period-label__dot" /> {t('common.monthlyOverview')}</div>
          </div>

          <section className="overview-grid" aria-label={t('dashboard.overviewAria')}>
            <MetricCard
              featured
              label={t('dashboard.revenueLabel')}
              value={formatCurrency(dashboardMetrics.revenue, {
                currency: store.currency,
                maximumFractionDigits: 0,
              })}
              note={t('dashboard.revenueNote')}
            />
            <div className="overview-ledger">
              <MetricCard
                label={t('dashboard.salesLabel')}
                value={dashboardMetrics.monthlyUnits.toLocaleString('en-US')}
                note={t('dashboard.salesNote')}
              />
              <MetricCard
                label={t('dashboard.profitLabel')}
                value={formatCurrency(dashboardMetrics.estimatedProfit, {
                  currency: store.currency,
                  maximumFractionDigits: 0,
                })}
                note={t('dashboard.profitNote')}
              />
              <MetricCard
                label={t('dashboard.productsLabel')}
                value={dashboardMetrics.productCount}
                note={t('dashboard.productsNote')}
              />
            </div>
          </section>

          <section className="products-section" id="products" aria-labelledby="products-heading">
            <div className="section-heading">
              <div>
                <div className="eyebrow">{t('catalog.eyebrow')}</div>
                <h2 id="products-heading">{t('catalog.title')} <span className="section-count">{products.length}</span></h2>
                <p>{t('catalog.description')}</p>
              </div>
              <span className="catalog-status"><span className="status-dot" /> {t('catalog.status')}</span>
            </div>
            <ProductTable
              products={products}
              currencyCode={store.currency}
              selectedProductId={simulatedProduct.id}
              onInspect={setSelectedProduct}
              onSimulate={(product) =>
                handleSelectProductForSimulation(product, { scrollToSimulator: true })
              }
            />
            <p className="table-disclaimer">{t('catalog.disclaimer')}</p>
          </section>

          <PricingSimulator
            products={products}
            demonstrationScenario={demonstrationScenario}
            selectedProduct={simulatedProduct}
            proposedPriceInput={proposedPriceInput}
            storeCurrency={store.currency}
            onSelectProduct={(product) => handleSelectProductForSimulation(product)}
            onChangeProposedPrice={setProposedPriceInput}
          />

          <GettingStarted
            onExplore={exploreProducts}
            onOpenSimulator={() => navigateTo('scenarios')}
          />
          <footer className="dashboard-footer">
            <span>{t('footer.tools')}</span>
            <span>{t('footer.disclaimer')}</span>
          </footer>
        </div>
      </main>

      <ProductDetailModal
        product={selectedProduct}
        currencyCode={store.currency}
        onClose={() => setSelectedProduct(null)}
        onSimulate={(product) =>
          handleSelectProductForSimulation(product, { scrollToSimulator: true })
        }
      />
    </div>
  )
}

export default App
