import { useMemo, useState } from 'react'
import { demonstrationScenario } from '../data/reference/coffeeBenchmark.js'
import { GettingStarted } from '../features/dashboard/components/GettingStarted.jsx'
import { MetricCard } from '../features/dashboard/components/MetricCard.jsx'
import { ProductDetailModal } from '../features/dashboard/components/ProductDetailModal.jsx'
import { ProductTable } from '../features/dashboard/components/ProductTable.jsx'
import { calculateDashboardMetrics } from '../features/dashboard/domain/calculateDashboardMetrics.js'
import { toDashboardProducts } from '../features/dashboard/domain/toDashboardProducts.js'
import { PricingSimulator } from '../features/simulation/components/PricingSimulator.jsx'
import { useWorkspace } from '../features/workspace/useWorkspace.js'
import { useLanguage } from '../i18n/useLanguage.js'
import { formatCurrency } from '../utils/formatCurrency.js'

function getDefaultProposedPrice(product) {
  return String(product.suggestedPrice ?? product.price)
}

function scrollToSection(sectionId) {
  document.getElementById(sectionId)?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  })
}

export function DashboardPage() {
  const { t } = useLanguage()
  const {
    activeBusiness,
    defaultBusiness,
    products: domainProducts,
    salesRecords,
  } = useWorkspace()

  const products = useMemo(
    () => toDashboardProducts(domainProducts, salesRecords),
    [domainProducts, salesRecords],
  )
  const dashboardMetrics = useMemo(
    () => calculateDashboardMetrics(products),
    [products],
  )
  const defaultSimulatedProduct = products[0]

  const [selectedProduct, setSelectedProduct] = useState(null)
  const [simulatedProduct, setSimulatedProduct] = useState(defaultSimulatedProduct)
  const [proposedPriceInput, setProposedPriceInput] = useState(() =>
    defaultSimulatedProduct ? getDefaultProposedPrice(defaultSimulatedProduct) : '',
  )

  const business = activeBusiness ?? defaultBusiness
  const storeCurrency = business?.baseCurrency ?? 'USD'
  const ownerName = business?.profile?.ownerName ?? ''
  const ownerFirstName = ownerName.split(/\s+/)[0] || ''

  function exploreProducts() {
    scrollToSection('products')
  }

  function handleSelectProductForSimulation(
    product,
    { scrollToSimulator = false } = {},
  ) {
    setSimulatedProduct(product)
    setProposedPriceInput(getDefaultProposedPrice(product))
    if (scrollToSimulator) {
      setSelectedProduct(null)
      scrollToSection('scenarios')
    }
  }

  return (
    <div className="dashboard-content" data-page="dashboard">
      <div className="welcome-row">
        <div>
          <h2>
            {t('dashboard.greeting', {
              name: t('store.ownerFirstName', {}, ownerFirstName),
            })}
          </h2>
          <p>
            {t('dashboard.subtitle')}{' '}
            <span className="demo-label">{t('common.demoData')}</span>
          </p>
        </div>
        <div className="period-label">
          <span className="period-label__dot" /> {t('common.monthlyOverview')}
        </div>
      </div>

      <section className="overview-grid" aria-label={t('dashboard.overviewAria')}>
        <MetricCard
          featured
          label={t('dashboard.revenueLabel')}
          value={formatCurrency(dashboardMetrics.revenue, {
            currency: storeCurrency,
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
              currency: storeCurrency,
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

      <section
        className="products-section"
        id="products"
        aria-labelledby="products-heading"
      >
        <div className="section-heading">
          <div>
            <div className="eyebrow">{t('catalog.eyebrow')}</div>
            <h2 id="products-heading">
              {t('catalog.title')}{' '}
              <span className="section-count">{products.length}</span>
            </h2>
            <p>{t('catalog.description')}</p>
          </div>
          <span className="catalog-status">
            <span className="status-dot" /> {t('catalog.status')}
          </span>
        </div>
        <ProductTable
          products={products}
          currencyCode={storeCurrency}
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
        storeCurrency={storeCurrency}
        onSelectProduct={(product) => handleSelectProductForSimulation(product)}
        onChangeProposedPrice={setProposedPriceInput}
      />

      <GettingStarted
        onExplore={exploreProducts}
        onOpenSimulator={() => scrollToSection('scenarios')}
      />
      <footer className="dashboard-footer">
        <span>{t('footer.tools')}</span>
        <span>{t('footer.disclaimer')}</span>
      </footer>

      <ProductDetailModal
        product={selectedProduct}
        currencyCode={storeCurrency}
        onClose={() => setSelectedProduct(null)}
        onSimulate={(product) =>
          handleSelectProductForSimulation(product, { scrollToSimulator: true })
        }
      />
    </div>
  )
}
