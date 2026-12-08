import { useMemo, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { workspaceStore } from '../../data/store/workspaceStore.js'
import { resolveWorkspace } from './resolveWorkspace.js'
import { WorkspaceContext } from './workspaceContext.js'

export function WorkspaceProvider({ children, store = workspaceStore }) {
  const { pathname } = useLocation()
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  )

  const value = useMemo(() => {
    const workspace = resolveWorkspace(pathname, snapshot.repository)
    const businessSummaries = {}

    for (const business of workspace.businesses) {
      businessSummaries[business.id] =
        snapshot.repository.businesses.getSummary(business.id)
    }

    return {
      ...workspace,
      businessSummaries,
      dataStatus: snapshot.loadStatus,
      dataError: snapshot.loadError,
      persistenceError: snapshot.persistenceError,
      storageAvailable: snapshot.storageAvailable,
      canManageData: snapshot.canManageData,
      recordIds: {
        businesses: snapshot.repository.businesses
          .getAll()
          .map((business) => business.id),
        products: snapshot.repository.products
          .getAll()
          .map((product) => product.id),
        salesRecords: snapshot.repository.salesRecords
          .getAll()
          .map((record) => record.id),
        scenarios: snapshot.repository.scenarios
          .getAll()
          .map((scenario) => scenario.id),
      },
      allProducts: snapshot.repository.products.getAll(),
      allSalesRecords: snapshot.repository.salesRecords.getAll(),
      allScenarios: snapshot.repository.scenarios.getAll(),
      actions: store.actions,
      resetLocalData: store.resetLocalData,
    }
  }, [pathname, snapshot, store])

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  )
}
