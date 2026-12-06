import { useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Sidebar } from './Components/layout/Sidebar.jsx'
import { DataStatusBanner } from './Components/layout/DataStatusBanner.jsx'
import { TopBar } from './Components/layout/TopBar.jsx'
import { useWorkspace } from './features/workspace/useWorkspace.js'
import { BusinessOverviewPage } from './pages/BusinessOverviewPage.jsx'
import { BusinessesPage } from './pages/BusinessesPage.jsx'
import { DashboardPage } from './pages/DashboardPage.jsx'
import { ImportsPage } from './pages/ImportsPage.jsx'
import { LandingPage } from './pages/LandingPage.jsx'
import {
  BusinessNotFoundPage,
  NotFoundPage,
} from './pages/NotFoundPage.jsx'
import { ProductsPage } from './pages/ProductsPage.jsx'
import { SalesPage } from './pages/SalesPage.jsx'
import { WorkspacePlaceholderPage } from './pages/WorkspacePlaceholderPage.jsx'

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const { pathname } = useLocation()
  const { isNotFound, routeBusinessId } = useWorkspace()

  if (pathname === '/') {
    return <LandingPage />
  }

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={isSidebarOpen}
        onNavigate={() => setIsSidebarOpen(false)}
        onToggle={() => setIsSidebarOpen((open) => !open)}
      />

      <main className="workspace" id="dashboard">
        <TopBar />
        <DataStatusBanner />

        {isNotFound ? (
          <BusinessNotFoundPage businessId={routeBusinessId} />
        ) : (
          <Routes>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="businesses" element={<BusinessesPage />} />
            <Route
              path="business/:businessId"
              element={<BusinessOverviewPage />}
            />
            <Route
              path="business/:businessId/products"
              element={<ProductsPage />}
            />
            <Route
              path="business/:businessId/sales"
              element={<SalesPage />}
            />
            <Route
              path="business/:businessId/imports"
              element={<ImportsPage />}
            />
            <Route
              path="business/:businessId/scenarios"
              element={<WorkspacePlaceholderPage section="scenarios" />}
            />
            <Route
              path="business/:businessId/settings"
              element={<WorkspacePlaceholderPage section="settings" />}
            />
            <Route
              path="business/:businessId/*"
              element={<NotFoundPage />}
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        )}
      </main>
    </div>
  )
}

export default App
