export class DomainValidationError extends Error {
  constructor(message, details = []) {
    super(message)
    this.name = 'DomainValidationError'
    this.code = 'DOMAIN_VALIDATION'
    this.details = details
  }
}
