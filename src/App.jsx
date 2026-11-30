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
import { formatCurrency } from './utils/formatCurrency'

const dashboardMetrics = calculateDashboardMetrics(products)
const defaultSimulatedProduct = products[0]

function getDefaultProposedPrice(product) {
  return String(product.suggestedPrice ?? product.price)
}

function App() {
  const [activeSection, setActiveSection] = useState('dashboard')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [simulatedProduct, setSimulatedProduct] = useState(defaultSimulatedProduct)
  const [proposedPriceInput, setProposedPriceInput] = useState(() =>
    getDefaultProposedPrice(defaultSimulatedProduct),
  )
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [notice, setNotice] = useState('')

  function navigateTo(section) {
    setActiveSection(section)
    setIsSidebarOpen(false)
    setNotice('')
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
        onSettings={() => setNotice('Store settings are not part of this preview yet.')}
        onToggle={() => setIsSidebarOpen((open) => !open)}
      />

      <main className="workspace" id="dashboard">
        <TopBar store={store} />
        <div className="dashboard-content">
          {notice && (
            <div className="notice" role="status">
              <span>{notice}</span>
              <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>
                <X size={16} />
              </button>
            </div>
          )}
          <div className="welcome-row">
            <div>
              <h2>Good morning, {store.owner.name.split(' ')[0]}</h2>
              <p>Here’s the latest from your store. <span className="demo-label">DEMO DATA</span></p>
            </div>
            <div className="period-label"><span className="period-label__dot" /> MONTHLY OVERVIEW</div>
          </div>

          <section className="overview-grid" aria-label="Monthly store overview">
            <MetricCard
              featured
              label="Monthly revenue"
              value={formatCurrency(dashboardMetrics.revenue, {
                currency: store.currency,
                maximumFractionDigits: 0,
              })}
              note="Based on current listed prices"
            />
            <div className="overview-ledger">
              <MetricCard
                label="Monthly sales"
                value={dashboardMetrics.monthlyUnits.toLocaleString('en-US')}
                note="Units sold across all products"
              />
              <MetricCard
                label="Estimated profit"
                value={formatCurrency(dashboardMetrics.estimatedProfit, {
                  currency: store.currency,
                  maximumFractionDigits: 0,
                })}
                note="Revenue less product costs"
              />
              <MetricCard
                label="Total products"
                value={dashboardMetrics.productCount}
                note="Across your product range"
              />
            </div>
          </section>

          <section className="products-section" id="products" aria-labelledby="products-heading">
            <div className="section-heading">
              <div>
                <div className="eyebrow">YOUR CATALOG</div>
                <h2 id="products-heading">Products <span className="section-count">{products.length}</span></h2>
                <p>A clear baseline for the products that keep your store moving.</p>
              </div>
              <span className="catalog-status"><span className="status-dot" /> All products</span>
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
            <p className="table-disclaimer">Fictional demonstration data for the FORESIGHT preview.</p>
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
            <span>FORESIGHT <span className="footer-dot">·</span> RETAIL DECISION TOOLS</span>
            <span>Numbers shown are for demonstration purposes only.</span>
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
