export function EmptyState({ icon: Icon, badge, title, description }) {
  return (
    <section className="empty-state">
      {Icon && (
        <span className="empty-state__icon" aria-hidden="true">
          <Icon size={22} strokeWidth={1.7} />
        </span>
      )}
      {badge && <span className="empty-state__badge">{badge}</span>}
      <h3>{title}</h3>
      <p>{description}</p>
    </section>
  )
}
