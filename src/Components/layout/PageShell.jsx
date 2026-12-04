export function PageShell({
  pageId,
  eyebrow,
  title,
  description,
  actions,
  badge,
  children,
}) {
  return (
    <div className="page-content" data-page={pageId}>
      <header className="page-heading">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <div className="page-heading__title-row">
          <h2>{title}</h2>
          {badge && <span className="demo-label">{badge}</span>}
        </div>
        {description && <p>{description}</p>}
        {actions && <div className="page-actions">{actions}</div>}
      </header>
      {children}
    </div>
  )
}
