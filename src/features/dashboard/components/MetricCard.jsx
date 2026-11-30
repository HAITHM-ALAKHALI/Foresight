export function MetricCard({
  label,
  value,
  note,
  featured = false,
}) {
  return (
    <article className={`metric-card${featured ? ' metric-card--featured' : ''}`}>
      <span className="metric-card__label">{label}</span>
      <strong className="metric-card__value">{value}</strong>
      <span className="metric-card__note">{note}</span>
    </article>
  )
}
