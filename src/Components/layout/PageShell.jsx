export function PageShell({
  pageId,
  eyebrow,
  title,
  description,
  actions,
  children,
}) {
  return (
    <div className="page-content" data-page={pageId}>
      <header className="page-heading">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
        {actions && <div className="page-actions">{actions}</div>}
      </header>
      {children}
    </div>
  )
}
