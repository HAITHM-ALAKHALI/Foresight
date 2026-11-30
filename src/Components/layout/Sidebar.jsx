import {
  BarChart3,
  Box,
  ChevronRight,
  CircleHelp,
  Menu,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react'
import { Brand } from '../Brand'

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'products', label: 'Products', icon: Box },
  { id: 'scenarios', label: 'Scenarios', icon: Sparkles },
]

export function Sidebar({
  activeSection,
  isOpen,
  onNavigate,
  onSettings,
  onToggle,
}) {
  return (
    <aside className={`sidebar${isOpen ? ' sidebar--open' : ''}`}>
      <div className="sidebar__top">
        <Brand />
        <button
          className="sidebar__menu-toggle"
          type="button"
          onClick={onToggle}
          aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={isOpen}
        >
          {isOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>

      <div className="sidebar__label">WORKSPACE</div>
      <nav className="sidebar__navigation" aria-label="Main navigation">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            className={`nav-item${activeSection === id ? ' nav-item--active' : ''}`}
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={activeSection === id ? 'page' : undefined}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
            {id !== 'dashboard' && <ChevronRight className="nav-item__arrow" size={15} />}
          </button>
        ))}
      </nav>

      <div className="sidebar__bottom">
        <div className="sidebar__support">
          <div className="sidebar__support-icon">
            <CircleHelp size={17} />
          </div>
          <div>
            <p>Here to help</p>
            <span>Your shop, in focus.</span>
          </div>
        </div>
        <button className="nav-item sidebar__settings" type="button" onClick={onSettings}>
          <Settings2 size={18} strokeWidth={1.8} />
          <span>Settings</span>
        </button>
        <div className="sidebar__version">FORESIGHT PREVIEW <span>·</span> 01</div>
      </div>
    </aside>
  )
}
