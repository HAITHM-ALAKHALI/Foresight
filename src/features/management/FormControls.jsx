function FieldMessages({ id, error, hint }) {
  return (
    <>
      {hint && !error && (
        <p className="form-field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="form-field__error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </>
  )
}

export function TextField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  type = 'text',
  ...inputProps
}) {
  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined

  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <input
        className={`form-input${error ? ' form-input--invalid' : ''}`}
        id={id}
        name={id}
        type={type}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...inputProps}
      />
      <FieldMessages id={id} error={error} hint={hint} />
    </div>
  )
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  options,
  placeholder,
  ...selectProps
}) {
  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined

  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <select
        className={`form-input form-select${error ? ' form-input--invalid' : ''}`}
        id={id}
        name={id}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...selectProps}
      >
        {placeholder !== undefined && (
          <option value="">{placeholder}</option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <FieldMessages id={id} error={error} hint={hint} />
    </div>
  )
}

export function FormActions({ children }) {
  return <div className="form-actions">{children}</div>
}

export function FormNotice({ type = 'info', children }) {
  if (!children) {
    return null
  }

  return (
    <p
      className={`management-feedback management-feedback--${type}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      {children}
    </p>
  )
}
