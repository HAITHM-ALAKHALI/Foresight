import { getBrowserStorage } from '../persistence/localDataPersistence.js'
import { createWorkspaceStore } from './createWorkspaceStore.js'

// The single application store. It reads and writes user-created records in
// localStorage when available and falls back to an in-memory store otherwise.
export const workspaceStore = createWorkspaceStore({
  storage: getBrowserStorage(),
})
