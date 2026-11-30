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
import { useLanguage } from '../../i18n/useLanguage.js'

const navigation = [
  { id: 'dashboard', icon: BarChart3 },
  { id: 'products', icon: Box },
  { id: 'scenarios', icon: Sparkles },
]

export function Sidebar({
  activeSection,
  isOpen,
  onNavigate,
  onSettings,
  onToggle,
}) {
  const { t } = useLanguage()

  return (
    <aside className={`sidebar${isOpen ? ' sidebar--open' : ''}`}>
      <div className="sidebar__top">
        <Brand />
        <button
          className="sidebar__menu-toggle"
          type="button"
          onClick={onToggle}
          aria-label={isOpen ? t('nav.closeMenu') : t('nav.openMenu')}
          aria-expanded={isOpen}
        >
          {isOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>

      <div className="sidebar__label">{t('nav.workspace')}</div>
      <nav className="sidebar__navigation" aria-label={t('nav.mainNavigation')}>
        {navigation.map(({ id, icon: Icon }) => (
          <button
            className={`nav-item${activeSection === id ? ' nav-item--active' : ''}`}
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={activeSection === id ? 'page' : undefined}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{t(`nav.${id}`)}</span>
            {id !== 'dashboard' && (
              <ChevronRight className="nav-item__arrow directional-icon" size={15} />
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar__bottom">
        <div className="sidebar__support">
          <div className="sidebar__support-icon">
            <CircleHelp size={17} />
          </div>
          <div>
            <p>{t('nav.helpTitle')}</p>
            <span>{t('nav.helpSubtitle')}</span>
          </div>
        </div>
        <button className="nav-item sidebar__settings" type="button" onClick={onSettings}>
          <Settings2 size={18} strokeWidth={1.8} />
          <span>{t('nav.settings')}</span>
        </button>
        <div className="sidebar__version">{t('nav.version')}</div>
      </div>
    </aside>
  )
}
