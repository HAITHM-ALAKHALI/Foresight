export class WorkspaceStoreError extends Error {
  constructor(code, message, details = []) {
    super(message)
    this.name = 'WorkspaceStoreError'
    this.code = code
    this.details = details
  }
}
