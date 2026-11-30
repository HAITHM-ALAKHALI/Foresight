import { ChevronDown, MapPin } from 'lucide-react'

export function TopBar({ store }) {
  const ownerName = store.owner.name
  const initials = store.owner.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((namePart) => namePart[0].toUpperCase())
    .join('')

  return (
    <header className="topbar">
      <div className="topbar__heading">
        <div className="eyebrow">STORE OVERVIEW</div>
        <h1>Dashboard</h1>
      </div>

      <div className="topbar__right">
        <div className="store-switcher" aria-label={`${store.name}, ${store.location}`}>
          <span className="store-switcher__icon" aria-hidden="true">
            <MapPin size={17} />
          </span>
          <span className="store-switcher__copy">
            <strong>{store.name}</strong>
            <small>{store.location}</small>
          </span>
          <ChevronDown size={15} className="store-switcher__chevron" />
        </div>
        <span className="topbar__divider" aria-hidden="true" />
        <button className="profile" type="button" aria-label={`Profile: ${ownerName}`}>
          <span className="profile__avatar" aria-hidden="true">{initials}</span>
          <span className="profile__copy">
            <strong>{ownerName}</strong>
            <small>{store.owner.role}</small>
          </span>
          <ChevronDown size={15} />
        </button>
      </div>
    </header>
  )
}
