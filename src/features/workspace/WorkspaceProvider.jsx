import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { resolveWorkspace } from './resolveWorkspace.js'
import { WorkspaceContext } from './workspaceContext.js'

export function WorkspaceProvider({ children }) {
  const { pathname } = useLocation()
  const value = useMemo(() => resolveWorkspace(pathname), [pathname])

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  )
}
